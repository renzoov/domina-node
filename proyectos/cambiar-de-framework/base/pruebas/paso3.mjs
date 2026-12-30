import { igual } from './ayuda.mjs';
import { contrato } from './contrato.mjs';
import { conFastify } from './enciende.mjs';
const K = { 'X-Clave': 'secreta' };
export default [
  ['Escribir también es cosa de Fastify', () => conFastify(async (v, vio) => { await v.manda('POST', '/tareas', { titulo: 'a' }, K); await v.manda('PATCH', '/tareas/1', { hecha: true }, K); await v.manda('DELETE', '/tareas/1', undefined, K); await v.manda('POST', '/tareas', { titulo: 7 }, K); await v.manda('POST', '/tareas', { titulo: 'a' }); igual(vio, [], 'Lo que llegó a la app vieja'); })],
  ...contrato(conFastify),
];
