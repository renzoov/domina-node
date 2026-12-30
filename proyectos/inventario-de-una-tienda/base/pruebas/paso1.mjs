import { cierto, igual, lanza } from './ayuda.mjs';
import { falla, tienda } from './tienda.mjs';
export default [
  ['La migración crea la tabla con sus reglas', () => tienda(async (t, { sql }) => { await sql("INSERT INTO productos (sku, nombre, precio) VALUES ('A', 'a', 1)"); for (const [q, que] of [["INSERT INTO productos (sku, nombre, precio) VALUES ('A', 'b', 1)", 'dos productos con el mismo sku'], ["UPDATE productos SET hay = -1", 'un «hay» negativo'], ["UPDATE productos SET precio = -1", 'un precio negativo'], ["INSERT INTO productos (nombre, precio) VALUES ('c', 1)", 'un producto sin sku']]) cierto(await lanza(() => sql(q)), `La base acepta ${que}`); }, { llena: false })],
  ['`alta` y `ver`', () => tienda(async (t) => { const p = { sku: 'TAZA', nombre: 'Taza', precio: 890, minimo: 0, hay: 0 }; igual(await t.alta({ sku: 'TAZA', nombre: 'Taza', precio: 890 }), p); igual(await t.ver('TAZA'), p); }, { llena: false })],
  ['Dar de alta otra vez cambia los datos, no lo que hay', () => tienda(async (t, { sql }) => { await t.alta({ sku: 'TAZA', nombre: 'Taza', precio: 890 }); await sql('UPDATE productos SET hay = 7'); igual(await t.alta({ sku: 'TAZA', nombre: 'Taza azul', precio: 990, minimo: 4 }), { sku: 'TAZA', nombre: 'Taza azul', precio: 990, minimo: 4, hay: 7 }); igual((await sql('SELECT 1 FROM productos')).length, 1); }, { llena: false })],
  ['Lo que no existe: `NoExiste`', () => tienda((t) => falla(() => t.ver('NADA'), 'NoExiste'), { llena: false })],
];
