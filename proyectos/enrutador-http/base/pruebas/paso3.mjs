import { igual } from './ayuda.mjs';
import { con } from './red.mjs';
const app = (a) => { a.get('/notas/:id', (req, res) => res.json({ id: req.params.id })); a.delete('/notas/:id', (req, res) => { res.statusCode = 204; res.end(); }); a.post('/notas', (req, res) => res.json({}, 201)); };
export default [
  ['Si la dirección existe con otro método, 405', () => con(app, async (pide) => igual((await pide('/notas/1', { method: 'PUT' })).estado, 405))],
  ['Y dice cuáles valen, en `Allow`', () => con(app, async (pide) => { igual((await pide('/notas/1', { method: 'PUT' })).cabeceras.get('allow'), 'DELETE, GET, HEAD'); igual((await pide('/notas')).cabeceras.get('allow'), 'POST'); })],
  ['Lo que no existe sigue siendo 404', () => con(app, async (pide) => igual((await pide('/nada', { method: 'PUT' })).estado, 404))],
  ['HEAD responde como GET, sin cuerpo', () => con(app, async (pide) => { const r = await pide('/notas/1', { method: 'HEAD' }); igual([r.estado, r.texto, r.cabeceras.get('content-length')], [200, '', '10']); })],
];
