import { GameController } from "./Game.js";
import { CanvasManager } from "./Canvas.js";
import { UIManager } from "./UI.js";

document.addEventListener("DOMContentLoaded", () => {
  // 1. Cria a Lógica do Jogo
  const game = new GameController();

  // 2. Inicializa o Motor do Canvas (agora passando o jogo junto!)
  const canvasManager = new CanvasManager("vectorCanvas", game);

  // 3. Inicializa a Interface conectando tudo
  const ui = new UIManager(game, canvasManager);
});
