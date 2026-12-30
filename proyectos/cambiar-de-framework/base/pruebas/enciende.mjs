import { trae } from './ayuda.mjs';
import { con } from './web.mjs';
/** Un servidor http con la app de Fastify, sin escuchar todavía */
const deFastify = async (app) => { await app.ready(); return app.server; };
export const conExpress = async (usa) => { const crear = await trae('src/express.js', 'crearExpress'), S = await import('../src/servicio.js').catch(() => null), servicio = S?.crearServicio?.(); return con(crear({ servicio }), (v) => usa(v, servicio)); };
/** Fastify, con la app vieja detrás. `vio` apunta lo que le llega a la vieja */
export const conFastify = async (usa, { viejo: hayViejo = true } = {}) => {
  const crear = await trae('src/fastify.js', 'crearFastify'), servicio = (await trae('src/servicio.js', 'crearServicio'))(), vio = [], vieja = (await trae('src/express.js', 'crearExpress'))({ servicio });
  const app = crear({ servicio, ...(hayViejo && { viejo: (req, res) => { vio.push(`${req.method} ${req.url}`); vieja(req, res); } }) });
  try { return await con(await deFastify(app), (v) => usa(v, vio, servicio)); } finally { await app.close().catch(() => {}); }
};
export const conHono = async (usa) => { const { createAdaptorServer } = await import('@hono/node-server'), crear = await trae('src/hono.js', 'crearHono'), servicio = (await trae('src/servicio.js', 'crearServicio'))(), app = crear({ servicio }); return con(createAdaptorServer({ fetch: app.fetch }), (v) => usa(v, app)); };
