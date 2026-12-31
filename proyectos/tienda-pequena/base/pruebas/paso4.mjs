import { igual } from './ayuda.mjs';
import { contiene, noContiene, rellena } from './web.mjs';
import { llena, texto, tienda } from './tienda.mjs';
export default [
  ['Se cambia la cantidad', () => tienda(async (v) => { await llena(v, { taza: 1 }); const r = await rellena(v, '/carrito', '/carrito/taza', { cantidad: '3' }); igual([r.estado, r.a], [303, '/carrito']); contiene(texto(await v.pide('/carrito')), 'Total: 37,50 €'); })],
  ['Con 0 se quita', () => tienda(async (v) => { await llena(v, { taza: 1, libreta: 1 }); await rellena(v, '/carrito', '/carrito/taza', { cantidad: '0' }); const r = await v.pide('/carrito'); noContiene(r, 'Taza'); contiene(r, 'Libreta'); })],
  ['Nunca más de las que hay', () => tienda(async (v) => { await llena(v, { mochila: 3 }); await llena(v, { mochila: 3 }); contiene(texto(await v.pide('/carrito')), 'Total: 236,00 €'); await v.envia('/carrito/mochila', { cantidad: 50 }); contiene(texto(await v.pide('/carrito')), 'Total: 236,00 €'); })],
  ['Lo agotado no se añade: 409', () => tienda(async (v) => { igual((await v.envia('/carrito', { producto: 'paraguas', cantidad: 1 })).estado, 409); contiene(await v.pide('/carrito'), 'vacío'); })],
  ['Una cantidad vacía o negativa: 400, y no borra nada', () => tienda(async (v) => { await llena(v, { taza: 2 }); for (const cantidad of ['', '-1', 'dos']) igual((await v.envia('/carrito/taza', { cantidad })).estado, 400, `«${cantidad}»`); contiene(texto(await v.pide('/carrito')), 'Total: 25,00 €'); })],
  ['El precio es el de ahora, no el de cuando lo añadió', () => tienda(async (v, { db }) => { await llena(v, { taza: 2 }); db.prepare("UPDATE productos SET precio = 1000 WHERE slug = 'taza'").run(); contiene(texto(await v.pide('/carrito')), 'Total: 20,00 €'); })],
];
