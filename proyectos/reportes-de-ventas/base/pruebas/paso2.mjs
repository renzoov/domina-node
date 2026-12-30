import { igual } from './ayuda.mjs';
import { de, muchos, pro } from './tienda.mjs';
const r = async (productos, mes = '2026-03') => (await de('src/resumen.js', 'resumir'))({ mes, productos });
export default [
  ['El título ya dice lo importante', async () => { const x = await r([pro('Pan', 700_000, 600_000), pro('Tarta', 548_000, 553_400)]); igual([x.total, x.titulo], [1_248_000, 'Ventas de marzo de 2026: 12.480 €, un 8 % más que el mes anterior']); igual((await r([pro('Pan', 750, 1000)])).titulo, 'Ventas de marzo de 2026: 8 €, un 25 % menos que el mes anterior'); }],
  ['Sin mes anterior no hay comparación, y si es igual lo dice', async () => { igual((await r([pro('Pan', 5000)])).titulo, 'Ventas de marzo de 2026: 50 €'); igual((await r([pro('Pan', 5001, 5000)])).titulo, 'Ventas de marzo de 2026: 50 €, igual que el mes anterior'); }],
  ['El producto que más pesa, esté donde esté en la lista', async () => { igual((await r([pro('Pan', 2000), pro('Tarta', 6000), pro('Café', 2000)])).destacado, 'Tarta es el 60 % de lo vendido.'); igual((await r([pro('Pan', 0, 900)])).destacado, 'No hubo ventas.'); igual((await r([])).titulo, 'Ventas de marzo de 2026: 0 €'); }],
  ['El pie dice de qué son los números', async () => igual((await r([])).pie, 'marzo de 2026, hora de Madrid. IVA incluido, sin devoluciones.')],
  ['`agrupar`: los primeros y «Otros», sin perder un céntimo', async () => { const agrupar = await de('src/resumen.js', 'agrupar'), todos = muchos(10), g = agrupar([...todos.toReversed(), pro('Nada', 0, 5)], 4), suma = (l) => l.reduce((t, p) => t + p.centimos, 0); igual(g.map((p) => p.producto), ['Producto 001', 'Producto 002', 'Producto 003', 'Otros (7)']); igual(suma(g), suma(todos)); igual(agrupar(todos.slice(0, 4), 4).map((p) => p.producto), ['Producto 001', 'Producto 002', 'Producto 003', 'Producto 004']); }],
];
