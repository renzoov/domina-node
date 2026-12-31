import { cierto, igual } from './ayuda.mjs';
import { con } from './red.mjs';
const pon = (a) => { a.get('/archivos/lista', (req, res) => res.json('la lista')); a.get('/archivos/*ruta', (req, res) => res.json(req.params)); a.get('/casas/:id/*resto', (req, res) => res.json(req.params)); };
export default [
  ['`*ruta` recoge uno o varios trozos', () => con(pon, async (pide) => { igual((await pide('/archivos/a.txt')).json, { ruta: 'a.txt' }); igual((await pide('/archivos/fotos/2026/playa.png?v=2')).json, { ruta: 'fotos/2026/playa.png' }); })],
  ['Si no queda nada, no es esa ruta', () => con(pon, async (pide) => { for (const r of ['/archivos', '/archivos/', '/casas/7', '/casas/7/']) igual((await pide(r)).estado, 404, `${r} debe dar`); })],
  ['Se junta con los parámetros de siempre', () => con(pon, async (pide) => igual((await pide('/casas/7/cocina/mesa')).json, { id: '7', resto: 'cocina/mesa' }))],
  ['Con espacios y acentos, y una dirección rota es un 400', () => con(pon, async (pide) => { igual((await pide('/archivos/mis%20fotos/caf%C3%A9.png')).json, { ruta: 'mis fotos/café.png' }); igual((await pide('/archivos/fotos/%zz')).estado, 400); })],
  ['Gana la primera que encaja, y el método cuenta', () => con(pon, async (pide) => { igual((await pide('/archivos/lista')).json, 'la lista'); const r = await pide('/archivos/a/b', { method: 'DELETE' }); igual(r.estado, 405); cierto(/GET/.test(r.cabeceras.get('allow') ?? ''), 'Falta la cabecera Allow'); })],
];
