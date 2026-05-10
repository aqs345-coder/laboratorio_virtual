// js/Game.js
import { Vector } from "./Vector.js";

export class GameController {
  constructor() {
    this.level = 1;
    this.challenge = 1;
    this.score = 0;
    this.vectors = [];
    this.helperLines = []; // Para as linhas tracejadas infinitas

    // Estado do Jogo
    this.targetResultant = null; // O que o jogador precisa alcançar {x, y, mag, ang}
    this.resultVector = null; // O vetor vermelho "R" desenhado pelo jogador
    this.questionStartTime = 0;

    // Configuração de Níveis (Baseado no seu gameConfig antigo)
    this.levelConfig = {
      1: { min: 2, max: 2, questions: 5 },
      2: { min: 2, max: 3, questions: 7 },
      3: { min: 3, max: 4, questions: 10 },
      4: { min: 4, max: 5, questions: 15 },
    };
    this.vectorNames = ["a", "b", "c", "d", "e"];
    this.colors = ["#4ade80", "#fbbf24", "#f87171", "#60a5fa", "#c084fc"];
  }

  loadLevel(levelNumber) {
    this.level = levelNumber;
    this.challenge = 1;
    this.score = 0;
    this.generateQuestion();
  }

  generateQuestion() {
    this.vectors = [];
    this.helperLines = [];
    this.resultVector = null;
    this.questionStartTime = Date.now();

    const config = this.levelConfig[this.level];
    // Sorteia quantos vetores a questão terá (ex: Nível 3 terá entre 3 e 4 vetores)
    const numVectors =
      Math.floor(Math.random() * (config.max - config.min + 1)) + config.min;

    let sumX = 0;
    let sumY = 0;
    let eqHTML = "<b>r</b> = ";

    // 1. Gera os vetores evitando colinearidade perfeita (baseado na lógica antiga)
    for (let i = 0; i < numVectors; i++) {
      let mag = Math.floor(5 + Math.random() * 11);
      let angle,
        validAngle = false,
        attempts = 0;

      while (!validAngle && attempts < 20) {
        angle = Math.random() * Math.PI * 2;
        validAngle = true;
        if (i > 0) {
          const prevAngle = Math.atan2(
            this.vectors[i - 1].y,
            this.vectors[i - 1].x,
          );
          let diff = Math.abs(angle - prevAngle);
          while (diff > Math.PI) diff -= Math.PI * 2;
          if (Math.abs(diff) < 0.26 || Math.abs(diff) > 2.88)
            validAngle = false; // Evita paralelos
        }
        attempts++;
      }

      // A matemática pura aqui não tem escala (a escala acontece no canvas)
      const vx = Math.cos(angle) * mag;
      const vy = Math.sin(angle) * mag;

      // Posição inicial no meio da tela (aproximado)
      const cx = 300 + (Math.random() - 0.5) * 150;
      const cy = 300 + (Math.random() - 0.5) * 150;

      this.vectors.push(
        new Vector(vx, vy, this.vectorNames[i], cx, cy, false, this.colors[i]),
      );
      // Armazena o sinal inicial (positivo)
      this.vectors[i].sign = 1;
    }

    // 2. Monta a equação e calcula o gabarito
    // Sorteia a ordem da equação para não ser sempre A+B+C
    let indices = Array.from({ length: numVectors }, (_, i) => i).sort(
      () => Math.random() - 0.5,
    );

    indices.forEach((idx, step) => {
      const vec = this.vectors[idx];
      // O primeiro vetor da equação costuma ser positivo, os outros 50/50
      let isSub = step > 0 ? Math.random() > 0.5 : false;

      if (isSub) {
        vec.sign = -1; // Armazena que este vetor é negativo na equação
        sumX -= vec.x;
        sumY -= vec.y;
        eqHTML += ` - <b>${vec.name}</b>`;
      } else {
        vec.sign = 1; // Armazena que este vetor é positivo
        sumX += vec.x;
        sumY += vec.y;
        eqHTML += (step === 0 ? "" : " + ") + `<b>${vec.name}</b>`;
      }
    });

    // Salva o gabarito exato
    this.targetResultant = {
      x: sumX,
      y: sumY,
      mag: Math.hypot(sumX, sumY),
      ang: Math.atan2(sumY, sumX),
    };

    // Atualiza a interface superior
    document.querySelector(".instruction-center h2").innerHTML =
      `Calcule: ${eqHTML}`;
    document.querySelector(".challenge-info").textContent =
      `Desafio: ${this.challenge}/${config.questions}`;
  }

  // --- AVALIAÇÃO DA RESPOSTA ---
  checkAnswer() {
    if (!this.resultVector) {
      return {
        success: false,
        msg: "Crie o Vetor Resultante (R) clicando duas vezes na tela!",
      };
    }

    // Calcula o resultado baseado nos vetores do sistema (levando em conta inversões)
    // O resultado do usuário é a soma dos componentes efetivos de todos os vetores
    let sumX = 0;
    let sumY = 0;
    for (const vec of this.vectors) {
      sumX += vec.effectiveX;
      sumY += vec.effectiveY;
    }

    // Compara com o gabarito já calculado em generateQuestion
    const targetX = this.targetResultant.x;
    const targetY = this.targetResultant.y;
    const targetMag = this.targetResultant.mag;
    const targetAng = this.targetResultant.ang;

    // Calcula os dados do vetor que o jogador desenhou
    const r = this.resultVector;
    const curMag = Math.hypot(r.x, r.y);
    let curAng = Math.atan2(r.y, r.x);

    // Tolerância (10 unidades para magnitude, 0.2 radianos para ângulo)
    const diffMag = Math.abs(curMag - targetMag);
    let diffAng = Math.abs(curAng - targetAng);
    if (diffAng > Math.PI) diffAng = 2 * Math.PI - diffAng;

    if (diffMag < 10 && diffAng < 0.2) {
      // Sucesso! Calcula pontuação
      const elapsedSecs = (Date.now() - this.questionStartTime) / 1000;
      const penalty = Math.floor(elapsedSecs * 5);
      const points = Math.max(0, 1000 - penalty);
      this.score += points;

      this.challenge++;
      const totalQ = this.levelConfig[this.level].questions;

      if (this.challenge > totalQ) {
        return {
          success: true,
          gameFinished: true,
          msg: `Nível Concluído! Pontos: ${this.score}`,
        };
      } else {
        this.generateQuestion(); // Carrega próxima questão
        return {
          success: true,
          gameFinished: false,
          msg: `Correto! +${points} pts`,
        };
      }
    } else {
      return {
        success: false,
        msg: "Incorreto. Verifique a direção e o tamanho do vetor resultante.",
      };
    }
  }
}
