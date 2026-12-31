import { cierto, igual, trae } from './ayuda.mjs';
import { lee, tienda } from './tienda.mjs';
import { con } from './web.mjs';
const llano = (t) => t?.replace(/\s/g, ' ') ?? t;
const web = (ventas, usa) => tienda(async (db, { vende }) => { await vende(...ventas); return con((await trae('src/app.js', 'crearApp'))({ db }), (v) => usa({ anual: async (mes = '2026-03') => { const r = await v.pide(`/reportes/${mes}`); igual(r.estado, 200, `GET /reportes/${mes}`); cierto('anual' in r.json, 'Falta «anual» en la respuesta'); return llano(r.json.anual); }, pdf: async (mes = '2026-03') => (await lee(Buffer.from(await (await fetch(`${v.raiz}/reportes/${mes}/ventas.pdf`)).arrayBuffer()))).hojas })); });
const EN = (centimos, dia, devuelta) => [1, 1, centimos, dia, devuelta];
export default [
  ['Más o menos que hace un año', () => web([EN(1000, '2025-03-10T10:00Z'), EN(1120, '2026-03-10T10:00Z'), EN(1030, '2026-04-10T10:00Z'), EN(1120, '2025-04-10T10:00Z')], async ({ anual }) => igual([await anual(), await anual('2026-04')], ['Un 12 % más que en marzo de 2025.', 'Un 8 % menos que en abril de 2025.']))],
  ['Igual, si redondeado es cero', () => web([EN(100_000, '2025-03-10T10:00Z'), EN(100_300, '2026-03-10T10:00Z')], async ({ anual }) => igual(await anual(), 'Igual que en marzo de 2025.'))],
  ['Sin ventas aquel mes, `null`; sin ventas este, un 100 % menos', () => web([EN(500, '2026-03-10T10:00Z'), EN(500, '2025-02-10T10:00Z')], async ({ anual }) => igual([await anual(), await anual('2026-02')], [null, 'Un 100 % menos que en febrero de 2025.']))],
  ['El mes de Madrid, y sin devoluciones', () => web([EN(100, '2025-02-28T23:30Z'), EN(100, '2025-03-31T21:30Z'), EN(900, '2025-03-31T22:30Z'), EN(900, '2025-02-28T22:30Z'), EN(900, '2025-03-10T10:00Z', true), EN(300, '2026-03-10T10:00Z')], async ({ anual }) => igual(await anual(), 'Un 50 % más que en marzo de 2025.'))],
  ['También en la primera página del PDF', () => web([EN(1000, '2025-03-10T10:00Z'), EN(1120, '2026-03-10T10:00Z')], async ({ pdf }) => { const [primera] = await pdf(); cierto(llano(primera).includes('Un 12 % más que en marzo de 2025.'), `En la primera página se lee: ${primera.slice(0, 300)}`); })],
  ['Y si no hay con qué comparar, el PDF no dice nada raro', () => web([EN(1120, '2026-03-10T10:00Z')], async ({ pdf, anual }) => { igual(await anual(), null); const t = (await pdf()).join(' '); cierto(!/null|undefined|NaN|Infinity|2025\./.test(t), `Se lee: ${t.slice(0, 300)}`); })],
];
