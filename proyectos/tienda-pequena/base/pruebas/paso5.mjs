import { cierto, igual } from './ayuda.mjs';
import { contiene } from './web.mjs';
import { llena, texto, tienda } from './tienda.mjs';
const quien = { nombre: '<i>Ana</i>', correo: 'ana@correo.com', direccion: 'Calle Mayor, 7' };
const compra = async (v) => { await llena(v, { taza: 2, libreta: 1 }); return (await v.envia('/pedidos', quien)).a; };
export default [
  ['El pedido se puede ver, con sus líneas y su total', () => tienda(async (v) => { const r = await v.pide(await compra(v)); igual(r.estado, 200); contiene(texto(r), 'Taza de barro', 'Libreta de rayas', '31,90 €', 'Calle Mayor, 7', '&lt;i&gt;Ana'); })],
  ['Aunque después suba el precio o cambie el nombre, el pedido sigue igual', () => tienda(async (v, { db }) => { const a = await compra(v); db.prepare("UPDATE productos SET precio = 9900, nombre = 'Taza cara' WHERE slug = 'taza'").run(); const r = texto(await v.pide(a)); contiene(r, 'Taza de barro', '31,90 €'); cierto(!r.includes('Taza cara'), 'Sale el nombre nuevo'); })],
  ['Un número inventado: 404', () => tienda(async (v) => { await compra(v); for (const x of ['1', '0'.repeat(32), "' OR 1=1 --"]) igual((await v.pide(`/pedidos/${encodeURIComponent(x)}`)).estado, 404, x); })],
  ['Nadie lo guarda por el camino: `Cache-Control: no-store`', () => tienda(async (v) => { const r = await v.pide(await compra(v)); cierto(/no-store/.test(r.cabeceras.get('cache-control') ?? ''), 'La página tiene datos personales'); })],
];
