// Lo que puede salir mal, dicho igual en las dos bases.
export class SinExistencias extends Error {
  constructor(producto) { super(`No quedan suficientes: ${producto}`); this.producto = producto; }
}
export class NoExiste extends Error {}
