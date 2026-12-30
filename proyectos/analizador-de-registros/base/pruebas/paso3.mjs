import { igual, trae } from './ayuda.mjs';
const LINEAS = ['GET / 200 10ms', 'GET / 200 20ms', 'GET /pagar 500 30ms', 'basura', 'GET /pagar 200 5ms', 'GET /nada 404 1ms', 'GET / 301 2ms'].map((l) => (l === 'basura' ? l : `2026-07-01T00:00:00.000Z 10.0.0.1 ${l}`));
const resume = async (l = LINEAS, o) => { async function* f() { yield* l; } return (await trae('src/registro.js', 'resumir'))(f(), o); };
export default [
  ['Cuenta las peticiones y las líneas que no se entienden', async () => { const r = await resume(); igual([r.peticiones, r.ilegibles], [6, 1]); }],
  ['Agrupa los estados por familia', async () => igual((await resume()).estados, { '2xx': 3, '3xx': 1, '4xx': 1, '5xx': 1 })],
  ['`rutas`: las más pedidas, con sus fallos (de 500 en adelante)', async () => igual((await resume(LINEAS, { top: 2 })).rutas, [{ ruta: '/', veces: 3, fallos: 0 }, { ruta: '/pagar', veces: 2, fallos: 1 }])],
  ['Si empatan, por orden alfabético', async () => igual((await resume(['b', 'c', 'a'].map((x) => `2026-07-01T00:00:00.000Z 10.0.0.1 GET /${x} 200 1ms`))).rutas.map((x) => x.ruta), ['/a', '/b', '/c'])],
  ['Una ruta llamada `/constructor` no rompe nada', async () => igual((await resume(['2026-07-01T00:00:00.000Z 10.0.0.1 GET /constructor 200 1ms'])).rutas, [{ ruta: '/constructor', veces: 1, fallos: 0 }])],
  ['Un registro vacío', async () => { const r = await resume([]); igual([r.peticiones, r.ilegibles, r.rutas], [0, 0, []]); }],
];
