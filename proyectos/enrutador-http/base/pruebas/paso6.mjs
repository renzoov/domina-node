import { igual, trae } from './ayuda.mjs';
import { con } from './red.mjs';
const monta = async (usa) => { const crearApp = await trae('src/app.js', 'crearApp'), notas = crearApp(), pasos = []; notas.usa((req, res, sigue) => { pasos.push('solo notas'); return sigue(); }); notas.get('/', (req, res) => res.json('lista')); notas.get('/:id', (req, res) => res.json({ id: req.params.id, url: req.url })); return con((a) => { a.usa('/api/notas', notas); a.get('/api/notas-viejas', (req, res) => res.json('viejas')); a.get('/', (req, res) => res.json(req.url)); }, (pide) => usa(pide, pasos)); };
export default [
  ['`app.usa(\'/api/notas\', otra)` cuelga una app de otra', () => monta(async (pide) => { igual((await pide('/api/notas')).json, 'lista'); igual((await pide('/api/notas/7')).json.id, '7'); })],
  ['La de dentro no sabe dónde está colgada', () => monta(async (pide) => { igual((await pide('/api/notas/7?a=1')).json.url, '/7?a=1'); igual((await pide('/')).json, '/'); })],
  ['`/api/notas-viejas` no es `/api/notas`', () => monta(async (pide) => igual((await pide('/api/notas-viejas')).json, 'viejas'))],
  ['Sus funciones de `usa` solo se aplican dentro', () => monta(async (pide, pasos) => { await pide('/'); igual(pasos, []); await pide('/api/notas/1'); igual(pasos, ['solo notas']); })],
  ['Lo que no existe dentro también es 404', () => monta(async (pide) => igual((await pide('/api/notas/7/fotos')).estado, 404))],
];
