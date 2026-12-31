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

const NOMBRES = {
  d: ['día', 'días'], h: ['hora', 'horas'], m: ['minuto', 'minutos'],
  s: ['segundo', 'segundos'], ms: ['milisegundo', 'milisegundos'],
};

/** 5400000 → '1h 30m' o, con { largo: true }, '1 hora 30 minutos' */
export function aTexto(ms, { largo = false } = {}) {
  const escribe = (n, unidad) => {
    if (!largo) return `${n}${unidad}`;
    const [uno, varios] = NOMBRES[unidad];
    return `${n} ${n === 1 ? uno : varios}`;
  };
  if (!Number.isFinite(ms) || ms < 0) throw new RangeError(`No es una duración: ${ms}`);
  let queda = Math.round(ms);                                 // antes de repartir: así no sale 60s
  const partes = [];
  for (const [unidad, vale] of Object.entries(UNIDADES)) {
    const cuantas = Math.floor(queda / vale);
    queda %= vale;
    if (cuantas) partes.push(escribe(cuantas, unidad));
  }
  return partes.join(' ') || escribe(0, 'ms');
}
