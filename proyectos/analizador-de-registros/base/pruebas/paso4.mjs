import { cierto, igual, trae } from './ayuda.mjs';
const T = async () => trae('src/tiempos.js', 'Tiempos');
export default [
  ['`percentil(50)`: la mitad tarda eso o menos', async () => { const t = new (await T())(); for (let i = 1; i <= 100; i++) t.apunta(i); igual([t.percentil(50), t.percentil(95), t.percentil(100)], [50, 95, 100]); }],
  ['El orden en que llegan da igual', async () => { const t = new (await T())(); for (const x of [900, 5, 5, 5]) t.apunta(x); igual([t.percentil(50), t.percentil(99)], [5, 900]); }],
  ['No guarda cada tiempo: un millón ocupa lo mismo que mil', async () => { const t = new (await T())(); for (let i = 0; i < 1000; i++) t.apunta(i % 300); const antes = JSON.stringify(Object.values(t)).length; for (let i = 0; i < 1_000_000; i++) t.apunta(i % 300); cierto(t.percentil(50) === 149 && t.cuantos === 1_001_000, `Debe contar 1001000, con la mitad en 149. Y salen ${t.cuantos} y ${t.percentil(50)}`); cierto(Object.values(t).every((v) => !Array.isArray(v) || v.length < 70_000) && JSON.stringify(Object.values(t)).length < antes * 3 + 1000, 'Está guardando los tiempos uno a uno'); }],
  ['Uno larguísimo no ocupa más: se queda en el tope, 60 000', async () => { const t = new (await T())(); t.apunta(5_000_000); igual(t.percentil(50), 60_000); }],
  ['Sin datos, `null`', async () => igual(new (await T())().percentil(50), null)],
  ['`resumir` ya los trae: `tiempos: { p50, p95, p99 }`', async () => { async function* f() { for (let i = 1; i <= 100; i++) yield `2026-07-01T00:00:00.000Z 10.0.0.1 GET / 200 ${i}ms`; } igual((await (await trae('src/registro.js', 'resumir'))(f())).tiempos, { p50: 50, p95: 95, p99: 99 }); }],
];
