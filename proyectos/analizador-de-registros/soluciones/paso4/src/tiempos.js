// Percentiles sin guardar los datos: una casilla por cada milisegundo, y cuántas veces salió.
const TOPE = 60_000;

export class Tiempos {
  #casillas = new Uint32Array(TOPE + 1);
  cuantos = 0;

  apunta(ms) {
    this.#casillas[Math.min(ms, TOPE)]++;
    this.cuantos++;
  }

  /** El menor tiempo que cubre a ese tanto por ciento */
  percentil(p) {
    if (!this.cuantos) return null;
    const meta = Math.ceil((p / 100) * this.cuantos);
    let van = 0;
    for (let ms = 0; ms <= TOPE; ms++) {
      van += this.#casillas[ms];
      if (van >= meta) return ms;
    }
  }
}
