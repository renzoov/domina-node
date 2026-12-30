// Un solo contrato. Cada comprobación recibe un almacén y no sabe qué base usa.
import { cierto, igual, lanza, trae } from './ayuda.mjs';
import { conMongo } from './mongo.mjs';
import { conBase } from './postgres.mjs';
import { NoExiste, SinExistencias } from '../src/errores.js';
import { PRODUCTOS } from '../src/ejemplo.js';
export const BASES = {
  PostgreSQL: (usa) => conBase(async (b) => usa(b.url, await trae('src/postgres.js', 'abrirPostgres'))),
  MongoDB: (usa) => conMongo(async (b) => usa(b.url, await trae('src/mongo.js', 'abrirMongo'))),
};
/** Un almacén abierto y con los productos de ejemplo. `reloj.t` es la hora */
export const con = (base, usa, { vacio = false } = {}) => BASES[base](async (url, abrir) => {
  const reloj = { t: Date.parse('2026-03-09T12:00:00Z') }, a = abrir(url, { ahora: () => new Date(reloj.t) });
  try { await a.prepara(); await a.prepara(); if (!vacio) for (const p of PRODUCTOS) await a.ponProducto(p); return await usa(a, reloj); } finally { await a.cierra(); }
});
export const L = (o) => Object.entries(o).map(([producto, cantidad]) => ({ producto, cantidad }));
export const hay = async (a) => Object.fromEntries((await a.productos()).map((p) => [p.id, p.hay]));
const falla = async (f, Clase) => { const e = await lanza(f); cierto(e instanceof Clase, `Se esperaba ${Clase.name}, y sale: ${e ? `${e.name}: ${e.message}` : 'ningún error'}`); return e; };
const CONTRATO = {
  vender: [
    ['`ponProducto` guarda, y si ya está lo cambia', (a) => a.ponProducto({ id: 'taza', nombre: 'Taza azul', precio: 900, hay: 3 }).then(async () => igual(await a.productos(), [PRODUCTOS[0], PRODUCTOS[1], { id: 'taza', nombre: 'Taza azul', precio: 900, hay: 3 }]))],
    ['Un pedido resta, suma el total y se puede leer', async (a) => { const p = await a.pedir({ cliente: 'ana', lineas: L({ taza: 2, libreta: 1 }) }), { id, ...resto } = p; cierto(typeof id === 'string' && id.length > 8, 'Falta un id'); igual(resto, { cliente: 'ana', cuando: '2026-03-09T12:00:00.000Z', total: 2230, estado: 'hecho', lineas: [{ producto: 'taza', nombre: 'Taza', precio: 890, cantidad: 2 }, { producto: 'libreta', nombre: 'Libreta', precio: 450, cantidad: 1 }] }); igual(await a.pedido(id), p); igual(await hay(a), { lampara: 1, libreta: 19, taza: 6 }); igual(await a.pedido('nada'), null); }],
    ['El pedido recuerda el precio de aquel día', async (a) => { const p = await a.pedir({ cliente: 'ana', lineas: L({ taza: 1 }) }); await a.ponProducto({ id: 'taza', nombre: 'Otra', precio: 1, hay: 9 }); igual((await a.pedido(p.id)).lineas[0], { producto: 'taza', nombre: 'Taza', precio: 890, cantidad: 1 }); }],
    ['Todo o nada: si falta una cosa, no se resta ninguna', async (a) => { const e = await falla(() => a.pedir({ cliente: 'ana', lineas: L({ libreta: 1, taza: 99 }) }), SinExistencias); igual(e.producto, 'taza'); await falla(() => a.pedir({ cliente: 'ana', lineas: L({ libreta: 1, nave: 1 }) }), NoExiste); igual(await hay(a), { lampara: 1, libreta: 20, taza: 8 }); }],
    ['Treinta a la vez para ocho tazas: ocho pedidos', async (a) => { const r = await Promise.allSettled(Array.from({ length: 30 }, (_, i) => a.pedir({ cliente: `c${i}`, lineas: L(i % 2 ? { taza: 1, libreta: 1 } : { libreta: 1, taza: 1 }) }))), malos = r.filter((x) => x.status === 'rejected' && !(x.reason instanceof SinExistencias)); cierto(!malos.length, `Un pedido falla con: ${malos[0]?.reason}`); igual(r.filter((x) => x.status === 'fulfilled').length, 8, 'Pedidos hechos'); igual(await hay(a), { lampara: 1, libreta: 12, taza: 0 }); }],
  ],
  lista: [
    ['Los pedidos de una persona, primero el último, por páginas', async (a, reloj) => { const ids = []; for (let i = 0; i < 5; i++) { if (i !== 3) reloj.t += 1000; ids.push((await a.pedir({ cliente: 'ana', lineas: L({ libreta: 1 }) })).id); } await a.pedir({ cliente: 'luis', lineas: L({ libreta: 1 }) }); const p1 = await a.pedidosDe('ana', { cuantos: 2 }), p2 = await a.pedidosDe('ana', { cuantos: 2, despues: p1[1].id }), p3 = await a.pedidosDe('ana', { cuantos: 2, despues: p2[1].id }), v = [...p1, ...p2, ...p3].map((p) => p.id); igual([p1.length, p2.length, p3.length], [2, 2, 1]); igual([v[0], v[4]], [ids[4], ids[0]]); igual([...v].sort(), [...ids].sort(), 'Cada pedido sale una vez, aunque dos sean del mismo instante. Los id'); igual(p1[0].lineas.length, 1); igual(await a.pedidosDe('nadie'), []); }],
    ['Cancelar devuelve las unidades, una sola vez', async (a) => { const p = await a.pedir({ cliente: 'ana', lineas: L({ taza: 3, lampara: 1 }) }); const r = await Promise.all([1, 2, 3, 4].map(() => a.cancelar(p.id))); igual(r.map((x) => x.estado), Array(4).fill('cancelado')); igual(await hay(a), { lampara: 1, libreta: 20, taza: 8 }); await falla(() => a.cancelar('nada'), NoExiste); }],
  ],
  ventas: [
    ['Unidades y total por producto, entre dos fechas', async (a, reloj) => { const vende = async (cuando, o) => { reloj.t = Date.parse(cuando); return a.pedir({ cliente: 'ana', lineas: L(o) }); }; await vende('2026-02-28T23:59:59Z', { taza: 1 }); await vende('2026-03-01T00:00:00Z', { taza: 2, libreta: 3 }); const x = await vende('2026-03-05T10:00:00Z', { lampara: 1 }); await vende('2026-03-31T23:59:59Z', { libreta: 2, taza: 1 }); await vende('2026-04-01T00:00:00Z', { taza: 1 }); await a.cancelar(x.id); const marzo = { desde: '2026-03-01T00:00:00Z', hasta: '2026-04-01T00:00:00Z' }; igual(await a.ventas(marzo), [{ producto: 'taza', unidades: 3, total: 2670 }, { producto: 'libreta', unidades: 5, total: 2250 }]); igual(await a.ventas({ desde: '2020-01-01T00:00:00Z', hasta: '2020-02-01T00:00:00Z' }), []); }],
    ['El total es el de lo que se cobró, no el de hoy', async (a) => { await a.pedir({ cliente: 'ana', lineas: L({ taza: 1 }) }); await a.ponProducto({ id: 'taza', nombre: 'Taza', precio: 1, hay: 1 }); igual((await a.ventas({ desde: '2026-01-01T00:00:00Z', hasta: '2027-01-01T00:00:00Z' }))[0].total, 890); }],
  ],
};
/** Las comprobaciones de una parte del contrato, en las bases que se pidan */
export const cumple = (parte, ...bases) => bases.flatMap((b) => CONTRATO[parte].map(([nombre, f]) => [`${b}: ${nombre[0].toLowerCase()}${nombre.slice(1)}`, () => con(b, f)]));
