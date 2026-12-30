/** Guarda los últimos usados. Al llenarse, sale el que lleva más tiempo sin usarse. */
export function crearCache({ maximo = 1000, vive = 60_000, ahora = Date.now } = {}) {
  const hay = new Map();                      // un Map recuerda el orden en que entran
  return {
    toma(clave) {
      const x = hay.get(clave);
      if (!x) return undefined;
      hay.delete(clave);
      if (x.hasta <= ahora()) return undefined;
      hay.set(clave, x);                      // vuelve a entrar: ahora es el más reciente
      return x.valor;
    },
    pon(clave, valor) {
      hay.delete(clave);
      hay.set(clave, { valor, hasta: ahora() + vive });
      if (hay.size > maximo) hay.delete(hay.keys().next().value);
    },
    quita: (clave) => hay.delete(clave),
    get cuantos() { return hay.size; },
  };
}
