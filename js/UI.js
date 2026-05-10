export class UIManager {
  constructor(game, canvas) {
    this.game = game;
    this.canvas = canvas;

    this.setupListeners();
  }

  setupListeners() {
    const mainMenu = document.getElementById("mainMenu");
    const gameInterface = document.getElementById("gameInterface");
    const displayLevel = document.getElementById("displayLevel");

    // ==================== TRANSIÇÃO DE TELAS ====================
    const playButtons = document.querySelectorAll(".btn-play");
    playButtons.forEach((button) => {
      button.addEventListener("click", (e) => {
        const level = parseInt(e.target.dataset.level);
        displayLevel.textContent = `Nível ${level}`;

        // Inicia a geração da fase no Game.js
        this.game.loadLevel(level);
        this.updateInterface();

        // Troca as telas
        mainMenu.classList.add("hidden");
        gameInterface.classList.remove("hidden");
        this.canvas.resize();
      });
    });
    document.getElementById("btnInvertVector").addEventListener("click", () => {
      const selected = this.canvas.selectedObject;
      if (selected) {
        selected.invert();
        this.updateInterface();
      } else {
        alert("Selecione um vetor primeiro!");
      }
    });
    document.getElementById("btnBackToMenu").addEventListener("click", () => {
      gameInterface.classList.add("hidden");
      mainMenu.classList.remove("hidden");
    });

    // ==================== MODAL DE COMO JOGAR ====================
    document.getElementById("btnHowToPlay").addEventListener("click", () => {
      document.getElementById("howToPlayModal").classList.remove("hidden");
    });
    document.getElementById("closeHowToPlay").addEventListener("click", () => {
      document.getElementById("howToPlayModal").classList.add("hidden");
    });

    // ==================== CONTROLES DO JOGO ====================

    // Botão Confirmar Resposta
    document.getElementById("btnConfirm").addEventListener("click", () => {
      // Chama a avaliação matemática lá no Game.js
      const result = this.game.checkAnswer();

      // Exibe o feedback (por enquanto usando o alert padrão do navegador)
      alert(result.msg);

      if (result.success && !result.gameFinished) {
        // Se acertou e tem mais questões, atualiza a tela para a próxima
        this.updateInterface();
      } else if (result.gameFinished) {
        // Se zerou o nível, volta pro menu
        document.getElementById("btnBackToMenu").click();
      }
    });

    // Botão Delete (Serve para resetar a fase atual limpando as bagunças do canvas)
    document.getElementById("btnDelete").addEventListener("click", () => {
      // Regerar a questão reseta as posições para o estado original
      this.game.generateQuestion();
      this.updateInterface();
    });
  }

  // Função que redesenha o painel lateral quando algo muda
  updateInterface() {
    const vectorListEl = document.getElementById("vectorList");
    vectorListEl.innerHTML = "";

    // Injeta o HTML dos vetores do sistema
    this.game.vectors.forEach((vec) => {
      vectorListEl.innerHTML += vec.getFormattedNotation();
    });

    // Atualiza os pontos
    document.querySelector(".score").textContent =
      `Pontuação: ${this.game.score}`;

    // Força o canvas a se redesenhar
    this.canvas.draw();
  }
}
