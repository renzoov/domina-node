import { igual, trae } from './ayuda.mjs';
import { BASES, L, con, cumple, hay } from './contrato.mjs';
import { con as visita } from './web.mjs';
BASES.SQLite = async (usa) => usa(':memory:', await trae('src/sqlite.js', 'abrirSqlite'));
const lee = async (a) => { const l = []; for await (const p of a.todos()) l.push(p); return l.sort((x, y) => (x.id < y.id ? -1 : 1)); };
const viaje = (de, a) => [`De ${de} a ${a}: llega todo, igual`, () => con(de, (x, reloj) => con(a, async (y) => { const mudar = await trae('src/mudar.js', 'mudar'); for (let i = 0; i < 4; i++) { reloj.t += 1000; await x.pedir({ cliente: 'ana', lineas: L({ taza: 1, libreta: 2 }) }); } const p = await x.pedir({ cliente: 'luis', lineas: L({ lampara: 1 }) }); igual((await mudar(x, y)).pedidos, 5); await x.cancelar(p.id); await mudar(x, y); igual(await lee(y), await lee(x)); igual(await y.productos(), await x.productos()); }, { vacio: true }))];
export default [
  ...cumple('vender', 'SQLite'), ...cumple('lista', 'SQLite'), ...cumple('ventas', 'SQLite'),
  viaje('SQLite', 'PostgreSQL'), viaje('MongoDB', 'SQLite'),
  ['La API funciona encima', () => con('SQLite', async (a) => visita((await trae('src/app.js', 'crearApp'))({ almacen: a }), async (v) => { const r = await v.manda('POST', '/pedidos', { cliente: 'ana', lineas: L({ taza: 2 }) }); igual([r.estado, r.json.total], [201, 1780]); igual((await v.manda('POST', '/pedidos', { cliente: 'ana', lineas: L({ taza: 99 }) })).estado, 409); igual((await v.manda('DELETE', `/pedidos/${r.json.id}`)).json.estado, 'cancelado'); igual(await hay(a), { lampara: 1, libreta: 20, taza: 8 }); }))],
];
