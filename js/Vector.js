export class Vector {
  // x e y são os módulos matemáticos. cx e cy são as coordenadas de origem no Canvas
  constructor(x, y, name, cx, cy, isMutable = false, color = "#a78bfa") {
    this.x = x;
    this.y = y;
    this.name = name.toLowerCase();
    this.cx = cx;
    this.cy = cy;
    this.isMutable = isMutable; // true apenas para o vetor Resultante (r)
    this.color = color;
    this.isSelected = false;
    this.isInverted = false; // true se o vetor foi invertido pelo jogador
  }

  get magnitude() {
    return Math.hypot(this.x, this.y);
  }

  get angle() {
    let ang = Math.atan2(this.y, this.x) * (180 / Math.PI);
    return ang < 0 ? ang + 360 : ang;
  }

  invert() {
    // 1. Descobre a posição exata da cabeça do vetor AGORA,
    // usando os valores "efetivos" (pois ele já pode estar invertido)
    const endX = this.cx + this.effectiveX * 20;
    const endY = this.cy - this.effectiveY * 20; // 2. A nova cauda (origem) passa a ser a cabeça antiga

    this.cx = endX;
    this.cy = endY; // 3. Apenas alternamos o estado.

    // NÃO mexemos no this.x e this.y! Assim evitamos a dupla negação
    // e os cálculos do CanvasManager invertem a cabeça automaticamente.
    this.isInverted = !this.isInverted;
  }

  get effectiveX() {
    return this.isInverted ? -this.x : this.x;
  }

  get effectiveY() {
    return this.isInverted ? -this.y : this.y;
  }

  getFormattedNotation() {
    const mag = this.magnitude.toFixed(1);
    const ang = this.angle.toFixed(1);
    const sign = this.isInverted ? "-" : "+";
    return `
            <div class="vector-item ${this.isSelected ? "selected" : ""}">
                <span class="vector-name" style="color:${this.color}"><b>${this.name}</b></span>
                ${this.isInverted ? "<small>(invertido)</small>" : ""}
                = ${this.x.toFixed(1)}î ${sign} ${Math.abs(this.y).toFixed(1)}ĵ
                <br>
                <span class="vector-details">|<b>${this.name}</b>| = ${mag} u.a ; θ<sub>x</sub> = ${ang}°</span>
            </div>
        `;
  }
}
