const UNIDADES = { d: 86_400_000, h: 3_600_000, m: 60_000, s: 1000, ms: 1 };
// ms antes que m: gana la primera que encaja
const PARTE = /(\d+(?:\.\d+)?)(ms|[dhms])/gi;
const ENTERO = /^\s*(?:\d+(?:\.\d+)?(?:ms|[dhms])\s*)+$/i;

/** '1h 30m' → 5400000 */
export function aMs(texto) {
  if (typeof texto !== 'string') throw new TypeError('La duración debe ser un texto, como 1h 30m');
  if (!ENTERO.test(texto)) {
    throw new RangeError(`No entiendo la duración «${texto}». Un ejemplo que vale: 1h 30m`);
  }
  let ms = 0;
  for (const [, numero, unidad] of texto.matchAll(PARTE)) {
    ms += Number(numero) * UNIDADES[unidad.toLowerCase()];
  }
  return Math.round(ms);
}

/** 5400000 → '1h 30m' */
export function aTexto(ms) {
  if (!Number.isFinite(ms) || ms < 0) throw new RangeError(`No es una duración: ${ms}`);
  let queda = Math.round(ms);                                 // antes de repartir: así no sale 60s
  const partes = [];
  for (const [unidad, vale] of Object.entries(UNIDADES)) {
    const cuantas = Math.floor(queda / vale);
    queda %= vale;
    if (cuantas) partes.push(`${cuantas}${unidad}`);
  }
  return partes.join(' ') || '0ms';
}
