import { Vector } from "./Vector.js";

export class CanvasManager {
  constructor(canvasId, gameController) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext("2d");
    this.game = gameController;

    this.scale = 20; // 1 unid = 20px
    this.snapDist = 15; // Distância magnética em pixels

    this.dragState = { active: false, obj: null, type: null, dx: 0, dy: 0 };
    this.selectedObject = null;

    // Agora as funções existem e não darão erro!
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.setupInteractions();
  }

  // ==================== RENDERIZAÇÃO ====================

  resize() {
    const parent = this.canvas.parentElement;
    if (parent && parent.clientWidth > 0) {
      this.canvas.width = parent.clientWidth;
      this.canvas.height = parent.clientHeight;
      this.centerX = this.canvas.width / 2;
      this.centerY = this.canvas.height / 2;
      this.draw();
    }
  }

  draw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.drawGrid();

    // Desenha os vetores do sistema
    for (let v of this.game.vectors) {
      this.drawVector(v);
    }
    // Desenha o vetor resultante (se existir)
    if (this.game.resultVector) {
      this.drawVector(this.game.resultVector);
    }
  }

  drawGrid() {
    this.ctx.strokeStyle = "#2a2b36";
    this.ctx.lineWidth = 1;
    for (let x = 0; x <= this.canvas.width; x += this.scale) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.canvas.height);
      this.ctx.stroke();
    }
    for (let y = 0; y <= this.canvas.height; y += this.scale) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.canvas.width, y);
      this.ctx.stroke();
    }

    // Eixos centrais mais escuros
    this.ctx.strokeStyle = "#1a1a24";
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(this.centerX, 0);
    this.ctx.lineTo(this.centerX, this.canvas.height);
    this.ctx.stroke();
    this.ctx.beginPath();
    this.ctx.moveTo(0, this.centerY);
    this.ctx.lineTo(this.canvas.width, this.centerY);
    this.ctx.stroke();
  }

  drawVector(v) {
    const ex = v.effectiveX;
    const ey = v.effectiveY;
    const endX = v.cx + ex * this.scale;
    const endY = v.cy - ey * this.scale; // Y inverte no canvas

    const isSel = this.selectedObject === v;

    // Brilho de seleção
    if (isSel) {
      this.ctx.strokeStyle = "rgba(255,255,255,0.3)";
      this.ctx.lineWidth = 12;
      this.ctx.lineCap = "round";
      this.ctx.beginPath();
      this.ctx.moveTo(v.cx, v.cy);
      this.ctx.lineTo(endX, endY);
      this.ctx.stroke();
    }

    this.ctx.strokeStyle = v.color;
    this.ctx.fillStyle = v.color;
    this.ctx.lineWidth = v.name === "r" ? 4 : 3;
    this.ctx.beginPath();
    this.ctx.moveTo(v.cx, v.cy);
    this.ctx.lineTo(endX, endY);
    this.ctx.stroke();

    // Cabeça da seta
    const ang = Math.atan2(endY - v.cy, endX - v.cx);
    const head = 15;
    this.ctx.beginPath();
    this.ctx.moveTo(endX, endY);
    this.ctx.lineTo(
      endX - head * Math.cos(ang - Math.PI / 6),
      endY - head * Math.sin(ang - Math.PI / 6),
    );
    this.ctx.lineTo(
      endX - head * Math.cos(ang + Math.PI / 6),
      endY - head * Math.sin(ang + Math.PI / 6),
    );
    this.ctx.fill();

    // Rótulo do vetor (letra)
    this.ctx.fillStyle = "#fff";
    this.ctx.font = "bold 14px Arial";
    this.ctx.fillText(
      v.name.toUpperCase(),
      (v.cx + endX) / 2 + 8,
      (v.cy + endY) / 2 - 8,
    );

    // Pontos de controle visual (nas extremidades) se selecionado
    if (isSel) {
      this.ctx.fillStyle = "#fff";
      this.ctx.beginPath();
      this.ctx.arc(v.cx, v.cy, 5, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.beginPath();
      this.ctx.arc(endX, endY, 5, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  // ==================== FÍSICA E INTERAÇÕES ====================

  getMousePos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  hitTestLine(mx, my, v) {
    const ex = v.effectiveX;
    const ey = v.effectiveY;
    const endX = v.cx + ex * this.scale;
    const endY = v.cy - ey * this.scale;
    const len = this.dist(v.cx, v.cy, endX, endY);
    if (len === 0) return false;

    const dot =
      ((mx - v.cx) * (endX - v.cx) + (my - v.cy) * (endY - v.cy)) / (len * len);
    if (dot < 0 || dot > 1) return false;

    const closestX = v.cx + dot * (endX - v.cx);
    const closestY = v.cy + dot * (endY - v.cy);
    return this.dist(mx, my, closestX, closestY) < 10;
  }

  setupInteractions() {
    // DUPLO CLIQUE: Cria Resultante (R)
    this.canvas.addEventListener("dblclick", (e) => {
      if (!this.game.resultVector) {
        const pos = this.getMousePos(e);
        this.game.resultVector = new Vector(
          4,
          0,
          "r",
          pos.x,
          pos.y,
          true,
          "#ef4444",
        );
        this.selectedObject = this.game.resultVector;
        this.draw();
      }
    });

    // MOUSE DOWN: Captura o objeto (qualquer parte dele)
    this.canvas.addEventListener("mousedown", (e) => {
      const { x, y } = this.getMousePos(e);
      let clicked = null;
      let type = null; // 'start', 'end', ou 'body'

      const allVectors = [...this.game.vectors];
      if (this.game.resultVector) allVectors.push(this.game.resultVector);

      // Verifica colisão (de cima para baixo na camada de desenho)
      for (let i = allVectors.length - 1; i >= 0; i--) {
        const v = allVectors[i];
        const ex = v.effectiveX;
        const ey = v.effectiveY;
        const endX = v.cx + ex * this.scale;
        const endY = v.cy - ey * this.scale;

        if (this.dist(x, y, endX, endY) < 15) {
          clicked = v;
          type = "end";
          break;
        }
        if (this.dist(x, y, v.cx, v.cy) < 15) {
          clicked = v;
          type = "start";
          break;
        }
        if (this.hitTestLine(x, y, v)) {
          clicked = v;
          type = "body";
          break;
        }
      }

      this.selectedObject = clicked;
      allVectors.forEach((v) => (v.isSelected = false));

      if (clicked) {
        clicked.isSelected = true;
        // Salva a distância exata de onde o mouse pegou o vetor para não dar "pulos"
        this.dragState = {
          active: true,
          obj: clicked,
          type: type,
          dx: x - clicked.cx,
          dy: y - clicked.cy,
        };
      }
      this.draw();
    });

    // MOUSE MOVE: Ímã Universal e Fluído
    this.canvas.addEventListener("mousemove", (e) => {
      if (!this.dragState.active) return;
      const { x, y } = this.getMousePos(e);
      const obj = this.dragState.obj;
      const type = this.dragState.type;

      // 1. Coleta todos os pontos magnéticos do mapa (Cabeças e Caudas dos OUTROS vetores)
      let targets = [];
      const allVecs = [...this.game.vectors];
      if (this.game.resultVector) allVecs.push(this.game.resultVector);

       for (let t of allVecs) {
         if (t === obj) continue; // Não tenta grudar nele mesmo
         targets.push({ x: t.cx, y: t.cy }); // Cauda
         targets.push({
           x: t.cx + t.effectiveX * this.scale,
           y: t.cy - t.effectiveY * this.scale,
         }); // Cabeça
       }

      // 2. Movimento: Translação (Vetores do Sistema ou Corpo do R) vs Deformação (Pontas do R)
      if (!obj.isMutable || type === "body") {
        // == MODO TRANSLAÇÃO Pura ==
        // Move o vetor por inteiro, garantindo módulo e ângulo perfeitos
        let newCx = x - this.dragState.dx;
        let newCy = y - this.dragState.dy;

        const xScaled = obj.x * this.scale;
        const yScaled = obj.y * this.scale;

        // Avalia se o vetor inteiro encontrou um ponto de snap pela cauda ou cabeça
        for (let t of targets) {
          // Tenta grudar pela cauda
          if (this.dist(newCx, newCy, t.x, t.y) < this.snapDist) {
            newCx = t.x;
            newCy = t.y;
            break;
          }
          // Tenta grudar pela cabeça
          let headX = newCx + xScaled;
          let headY = newCy - yScaled;
          if (this.dist(headX, headY, t.x, t.y) < this.snapDist) {
            newCx = t.x - xScaled;
            newCy = t.y + yScaled;
            break;
          }
        }

        // Aplica a nova posição
        obj.cx = newCx;
        obj.cy = newCy;
      } else {
        // == MODO DEFORMAÇÃO (Apenas para as pontas do Vetor R) ==
        let targetX = x;
        let targetY = y;

        // Tenta dar snap no mouse isoladamente
        for (let t of targets) {
          if (this.dist(x, y, t.x, t.y) < this.snapDist) {
            targetX = t.x;
            targetY = t.y;
            break;
          }
        }

        if (type === "start") {
          // Puxando a Cauda: A cabeça fica presa
          const fixedHeadX = obj.cx + obj.x * this.scale;
          const fixedHeadY = obj.cy - obj.y * this.scale;
          obj.cx = targetX;
          obj.cy = targetY;
          obj.x = (fixedHeadX - obj.cx) / this.scale;
          obj.y = -(fixedHeadY - obj.cy) / this.scale;
        } else if (type === "end") {
          // Puxando a Cabeça: A cauda fica presa
          obj.x = (targetX - obj.cx) / this.scale;
          obj.y = -(targetY - obj.cy) / this.scale;
        }
      }

      this.draw();
    });

    // MOUSE UP: Solta a peça
    this.canvas.addEventListener("mouseup", () => {
      this.dragState.active = false;
    });
  }
}
// Delete a função applyMagnet se ela ainda estiver sobrando aqui embaixo!
