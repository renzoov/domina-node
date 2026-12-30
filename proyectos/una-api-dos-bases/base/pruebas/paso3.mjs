import { igual, trae } from './ayuda.mjs';
import { L, con, cumple } from './contrato.mjs';
import { con as visita } from './web.mjs';
export default [
  ...cumple('vender', 'MongoDB'),
  ['Y las rutas de antes sirven sin tocarlas', () => con('MongoDB', async (a) => visita((await trae('src/app.js', 'crearApp'))({ almacen: a }), async (v) => { const r = await v.manda('POST', '/pedidos', { cliente: 'ana', lineas: L({ taza: 2 }) }); igual([r.estado, r.json.total], [201, 1780]); igual((await v.pide(r.a)).json, r.json); igual((await v.manda('POST', '/pedidos', { cliente: 'ana', lineas: L({ taza: 9 }) })).estado, 409); }))],
];
