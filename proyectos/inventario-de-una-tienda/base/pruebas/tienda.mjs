import { cierto, igual, lanza } from './ayuda.mjs';
import { conBase } from './postgres.mjs';
const prepara = async (url) => { const { abrir, migrar } = await import('../src/db.js'), db = abrir(url); try { await migrar(db); } catch (e) { throw new Error(`Las migraciones no se aplican: ${e.cause?.message ?? e.message}`); } finally { await db.$client.end(); } };
/** Una base con tus migraciones, tres productos con existencias (TAZA 10, LIBR 5, LAMP 1), y tus funciones */
export const tienda = (usa, { llena = true } = {}) => conBase(async ({ url, sql }) => {
  const m = await import('../src/inventario.js').catch((e) => { throw new Error(`src/inventario.js: ${e.message}`); }), { abrir } = await import('../src/db.js'), db = abrir(url);
  const t = new Proxy(m, { get: (o, n) => { cierto(typeof o[n] === 'function', `Falta escribir y exportar ${String(n)}() en src/inventario.js`); return (...a) => o[n](db, ...a); } });
  try { if (llena) { for (const [sku, precio] of [['TAZA', 890], ['LIBR', 450], ['LAMP', 3490]]) await t.alta({ sku, nombre: sku, precio, minimo: 3 }); if (m.comprar) for (const [s, n] of [['TAZA', 10], ['LIBR', 5], ['LAMP', 1]]) await t.comprar(s, n); } return await usa(t, { sql, db }); } finally { await db.$client.end(); }
}, prepara);
export const falla = async (f, nombre) => { const e = await lanza(f); igual(e?.constructor.name, nombre, `La clase del error («${e?.message}»)`); };
export const hay = async (t, ...s) => Promise.all(s.map(async (x) => (await t.ver(x)).hay));
/** Lo que hay tiene que ser la suma de los movimientos */
export const cuadra = async (sql) => igual(await sql('SELECT p.sku, p.hay, coalesce(sum(m.cantidad), 0)::int AS suma FROM productos p LEFT JOIN movimientos m ON m.producto_id = p.id GROUP BY p.id HAVING p.hay <> coalesce(sum(m.cantidad), 0)'), [], 'Productos en los que «hay» no es la suma de sus movimientos');
