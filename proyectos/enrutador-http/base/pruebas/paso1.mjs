import { cierto, igual } from './ayuda.mjs';
import { con } from './red.mjs';
const app = (a) => { a.get('/', (req, res) => res.json({ hola: 'mundo' })); a.get('/notas', (req, res) => res.json(['pan'])); a.post('/notas', (req, res) => res.json({ creada: true }, 201)); a.get('/lenta', async (req, res) => { await new Promise((r) => setTimeout(r, 10)); res.json('tarde'); }); };
export default [
  ['Cada dirección llama a su función', () => con(app, async (pide) => { igual((await pide('/')).json, { hola: 'mundo' }); igual((await pide('/notas')).json, ['pan']); })],
  ['`res.json` pone el tipo y el estado', () => con(app, async (pide) => { const r = await pide('/notas', { method: 'POST' }); igual(r.estado, 201); cierto(/^application\/json/.test(r.cabeceras.get('content-type')), 'Falta Content-Type: application/json'); })],
  ['La misma dirección, con otro método, es otra ruta', () => con(app, async (pide) => { igual((await pide('/notas', { method: 'POST' })).json, { creada: true }); igual((await pide('/notas')).estado, 200); })],
  ['Lo que va detrás de `?` no cambia la ruta', () => con(app, async (pide) => igual((await pide('/notas?orden=fecha')).json, ['pan']))],
  ['Una dirección que no existe responde 404, en JSON', () => con(app, async (pide) => { const r = await pide('/nada'); igual(r.estado, 404); cierto(typeof r.json?.error === 'string', 'El cuerpo debe ser { "error": "…" }'); })],
];
