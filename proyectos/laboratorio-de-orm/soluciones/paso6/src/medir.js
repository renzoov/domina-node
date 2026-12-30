import { isDeepStrictEqual } from 'node:util';

/** Repite `hacer` y dice la mediana y el peor de cada veinte, en milisegundos. Las primeras vueltas no cuentan. */
export async function mide(hacer, { calienta = 20, vueltas = 200, reloj = () => performance.now() } = {}) {
  for (let i = 0; i < calienta; i++) await hacer();
  const tiempos = [];
  for (let i = 0; i < vueltas; i++) {
    const t = reloj();
    await hacer();
    tiempos.push(reloj() - t);
  }
  tiempos.sort((a, b) => a - b);
  const en = (parte) => tiempos[Math.min(tiempos.length - 1, Math.ceil(tiempos.length * parte) - 1)];
  return { mediana: en(0.5), p95: en(0.95) };
}

/** Compara varias formas de hacer lo mismo. La primera es la referencia: quien no responda igual queda fuera. */
export async function compara(url, herramientas, opciones) {
  const tabla = [];
  let referencia;
  for (const [nombre, abrir] of Object.entries(herramientas)) {
    let consultas = 0;
    const x = await abrir(url, () => { consultas++; });
    try {
      await x.pedidos();                      // la primera vez, algunas preguntan cosas a la base
      consultas = 0;
      const sale = await x.pedidos(), cuantas = consultas;
      referencia ??= sale;
      const igual = isDeepStrictEqual(sale, referencia);
      // Más consultas que pedidos: hay una por cada fila
      const fila = { nombre, consultas: cuantas, igual, sospechoso: sale.length > 1 && cuantas > sale.length };
      tabla.push(igual ? { ...fila, ...(await mide(() => x.pedidos(), opciones)) } : fila);
    } finally {
      await x.cerrar();
    }
  }
  return tabla.sort((a, b) => (a.mediana ?? Infinity) - (b.mediana ?? Infinity));
}
