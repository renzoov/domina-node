import { igual, trae } from './ayuda.mjs';
import { L, con, cumple } from './contrato.mjs';
import { con as visita } from './web.mjs';
export default [
  ...cumple('lista', 'PostgreSQL', 'MongoDB'),
  ...['PostgreSQL', 'MongoDB'].map((b) => [`${b}: por HTTP`, () => con(b, async (a) => visita((await trae('src/app.js', 'crearApp'))({ almacen: a }), async (v) => { const ids = []; for (let i = 0; i < 3; i++) ids.push((await v.manda('POST', '/pedidos', { cliente: 'ana', lineas: L({ taza: 1 }) })).json.id); const p = (await v.pide('/pedidos?cliente=ana&cuantos=2')).json; igual(p.length, 2); igual((await v.pide(`/pedidos?cliente=ana&cuantos=2&despues=${p[1].id}`)).json.length, 1); for (const q of ['', '?cliente=ana&cuantos=0', '?cliente=ana&cuantos=51']) igual((await v.pide(`/pedidos${q}`)).estado, 400, `/pedidos${q}`); const r = await v.manda('DELETE', `/pedidos/${ids[0]}`); igual([r.estado, r.json.estado], [200, 'cancelado']); igual((await v.manda('DELETE', '/pedidos/nada')).estado, 404); }))]),
];
