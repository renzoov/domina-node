import { cierto, igual } from './ayuda.mjs';
import { contiene, rellena } from './web.mjs';
import { llena, texto, tienda } from './tienda.mjs';
export default [
  ['Desde la página de un producto se añade al carrito', () => tienda(async (v) => { const r = await rellena(v, '/productos/taza', '/carrito', { cantidad: '2' }); igual([r.estado, r.a], [303, '/carrito']); contiene(texto(await v.pide('/carrito')), 'Taza de barro', '25,00 €'); })],
  ['Añadir otra vez suma', () => tienda(async (v) => { await llena(v, { taza: 1, libreta: 2 }); await llena(v, { taza: 2 }); contiene(texto(await v.pide('/carrito')), 'Total: 51,30 €'); })],
  ['En todas las páginas se ve cuántas cosas llevas', () => tienda(async (v) => { contiene(await v.pide('/'), 'Carrito (0)'); await llena(v, { taza: 1, libreta: 2 }); contiene(await v.pide('/'), 'Carrito (3)'); })],
  ['Cada persona tiene el suyo', () => tienda(async (v, { otro }) => { await llena(v, { taza: 1 }); contiene(await otro().pide('/carrito'), 'vacío'); })],
  ['Sobrevive a cerrar la pestaña: la cookie dura 30 días, es `HttpOnly` y no dice nada', () => tienda(async (v) => { const r = await v.envia('/carrito', { producto: 'taza', cantidad: 1 }), c = r.cabeceras.getSetCookie().join(); cierto(/max-age=2592000/i.test(c) && /httponly/i.test(c), `La cookie: ${c || 'ninguna'}`); cierto(!/taza|1250/.test(decodeURIComponent(c)), 'El contenido va en la base de datos, no en la cookie'); })],
  ['Mirar no crea carritos', () => tienda(async (v, { db }) => { const r = await v.pide('/carrito'); igual(r.cabeceras.getSetCookie(), []); igual(db.prepare('SELECT count(*) AS n FROM carritos').get().n, 0); })],
  ['Un producto que no existe o una cantidad rara: 400', () => tienda(async (v, { db }) => { for (const c of [{ producto: 'nave', cantidad: 1 }, { producto: 'taza', cantidad: -2 }, { producto: 'taza', cantidad: '1.5' }, { producto: 'taza', cantidad: 'mil' }, {}]) igual((await v.envia('/carrito', c)).estado, 400, JSON.stringify(c)); igual(db.prepare('SELECT count(*) AS n FROM carritos').get().n, 0); })],
];
