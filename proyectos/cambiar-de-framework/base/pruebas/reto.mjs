import { igual } from './ayuda.mjs';
import { conExpress, conFastify, conHono } from './enciende.mjs';
const K = { 'X-Clave': 'secreta' }, llena = async (v) => { for (const [i, hecha] of [true, false, true, true, false].entries()) await v.manda('POST', '/tareas', { titulo: `t${i + 1}`, hecha }, K); }, vacia = (v, q = '?hecha=true', k = K) => v.manda('DELETE', `/tareas${q}`, undefined, k), quedan = async (v) => (await v.pide('/tareas')).json.tareas.map((t) => t.titulo), dice = (r) => [r.estado, r.json?.error?.codigo];
const reto = (nombre, con) => [
  [`${nombre}: borra las hechas, y solo esas`, () => con(async (v) => { await llena(v); const r = await vacia(v); igual([r.estado, r.json, await quedan(v)], [200, { borradas: 3 }, ['t2', 't5']]); igual((await vacia(v)).json, { borradas: 0 }, 'La segunda vez'); })],
  [`${nombre}: sin \`?hecha=true\` no borra nada`, () => con(async (v) => { await llena(v); for (const q of ['', '?hecha=false', '?hecha=', '?hecha=si', '?otra=true']) igual(dice(await vacia(v, q)), [400, 'datos_incorrectos'], `DELETE /tareas${q}`); igual((await quedan(v)).length, 5); })],
  [`${nombre}: sin la clave, 401`, () => con(async (v) => { await llena(v); igual(dice(await vacia(v, '?hecha=true', {})), [401, 'sin_clave']); igual((await quedan(v)).length, 5); })],
  [`${nombre}: los números no se repiten`, () => con(async (v) => { await v.manda('POST', '/tareas', { titulo: 'a', hecha: true }, K); await vacia(v); igual((await v.manda('POST', '/tareas', { titulo: 'b' }, K)).json?.id, 2); })],
];
export default [...reto('Express', conExpress), ...reto('Fastify', (usa) => conFastify(usa, { viejo: false })), ...reto('Hono', conHono)];
