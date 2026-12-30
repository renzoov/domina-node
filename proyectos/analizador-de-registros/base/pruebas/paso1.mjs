import { igual, trae } from './ayuda.mjs';
const lee = async (t) => (await trae('src/registro.js', 'leerLinea'))(t);
export default [
  ['Una línea normal', async () => igual(await lee('2026-07-01T00:00:00.000Z 10.0.3.141 GET /productos 200 34ms'), { hora: '2026-07-01T00:00:00.000Z', ip: '10.0.3.141', metodo: 'GET', ruta: '/productos', estado: 200, ms: 34 })],
  ['La ruta, sin lo que va detrás de `?`', async () => igual((await lee('2026-07-01T00:00:00.000Z 10.0.0.1 GET /buscar?q=pan%20duro 200 5ms')).ruta, '/buscar')],
  ['El estado y el tiempo son números', async () => { const r = await lee('2026-07-01T00:00:00.000Z 10.0.0.1 POST /pagar 500 1200ms'); igual([r.estado, r.ms], [500, 1200]); }],
  ['Lo que no se entiende da `null`, sin romperse', async () => { for (const t of ['', 'basura', '2026-07-01T00:00:00.000Z 10.0.0.1 GET /productos 200', '2026-07-01T00:00:00.000Z 10.0.0.1 GET / doscientos 3ms']) igual(await lee(t), null, `Con ${JSON.stringify(t)} debe salir`); }],
];
