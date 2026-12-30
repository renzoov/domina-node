import { igual } from './ayuda.mjs';
import { con } from './red.mjs';
const app = (a) => { a.get('/notas/nueva', (req, res) => res.json('formulario')); a.get('/notas/:id', (req, res) => res.json(req.params)); a.get('/personas/:persona/notas/:nota', (req, res) => res.json(req.params)); a.get('/buscar', (req, res) => res.json({ q: req.consulta.get('q'), params: req.params })); a.get('/v1.0/estado', (req, res) => res.json('ok')); };
export default [
  ['`:id` guarda ese trozo en `req.params`', () => con(app, async (pide) => igual((await pide('/notas/42')).json, { id: '42' }))],
  ['Puede haber varios parámetros', () => con(app, async (pide) => igual((await pide('/personas/ana/notas/7')).json, { persona: 'ana', nota: '7' }))],
  ['Un parámetro es un solo trozo, y no puede estar vacío', () => con(app, async (pide) => { igual((await pide('/notas/42/fotos')).estado, 404); igual((await pide('/notas/')).estado, 404); })],
  ['Gana la primera ruta que se declaró', () => con(app, async (pide) => igual((await pide('/notas/nueva')).json, 'formulario'))],
  ['Los parámetros llegan descodificados', () => con(app, async (pide) => igual((await pide('/notas/pan%20y%20caf%C3%A9')).json, { id: 'pan y café' }))],
  ['Uno mal escrito responde 400 y no tumba el servidor', () => con(app, async (pide) => { igual((await pide('/notas/%E0%A4%A')).estado, 400); igual((await pide('/notas/1')).estado, 200); })],
  ['`req.consulta` tiene lo que va detrás de `?`', () => con(app, async (pide) => igual((await pide('/buscar?q=pan%20duro')).json, { q: 'pan duro', params: {} }))],
  ['Un punto en la ruta es un punto', () => con(app, async (pide) => { igual((await pide('/v1.0/estado')).estado, 200); igual((await pide('/v1x0/estado')).estado, 404); })],
];
