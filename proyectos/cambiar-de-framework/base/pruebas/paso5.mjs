import { igual } from './ayuda.mjs';
import { contrato } from './contrato.mjs';
import { conHono } from './enciende.mjs';
export default [
  ['Responde también sin red: una `Request` entra y una `Response` sale', () => conHono(async (v, app) => { const r = await app.request('/tareas', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Clave': 'secreta' }, body: '{"titulo":"a"}' }); igual([r.status, (await r.json()).titulo], [201, 'a']); })],
  ...contrato(conHono),
];
