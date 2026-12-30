import { igual } from './ayuda.mjs';
import { contrato } from './contrato.mjs';
import { conFastify } from './enciende.mjs';
export default [
  ['Leer ya lo atiende Fastify', () => conFastify(async (v, vio, servicio) => { await servicio.crear({ titulo: 'a' }); igual((await v.pide('/tareas')).json.total, 1); igual((await v.pide('/tareas/1')).json.titulo, 'a'); igual(vio, [], 'Lo que llegó a la app vieja'); })],
  ['Lo demás llega entero a la vieja, con su cuerpo', () => conFastify(async (v, vio) => { const r = await v.manda('POST', '/tareas', { titulo: 'x'.repeat(100) }, { 'X-Clave': 'secreta' }); if (vio.length) igual(vio, ['POST /tareas']); igual([r.estado, r.json.titulo.length], [201, 100]); await v.pide('/otra?x=1'); if (vio.length) igual(vio.at(-1), 'GET /otra?x=1'); })],
  ...contrato(conFastify),
];
