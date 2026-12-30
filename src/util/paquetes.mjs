// Paquetes de npm que las lecciones usan dentro del simulador. herramientas/motor.mjs los une en public/paquetes/, y cada página descarga solo los suyos.
/** Nombre → otros paquetes de esta lista que comparte (los demás van dentro) @type {Record<string, string[]>} */
export const PAQUETES = {
  express: [], cors: [], helmet: [], compression: [], 'cookie-parser': [], 'express-session': [], 'express-rate-limit': [], multer: [],
  ejs: [], pug: [], handlebars: [], hbs: ['handlebars'], 'express-handlebars': ['handlebars'],
  zod: [], jose: [], croner: [], nodemailer: [],
  fastify: [], 'fastify-plugin': [],
  graphql: [], dataloader: [], 'graphql-yoga': ['graphql'], '@apollo/server': ['graphql'], '@as-integrations/express5': ['express', '@apollo/server'], '@apollo/server/standalone': ['@apollo/server'], '@apollo/server/plugin/drainHttpServer': [],
  protobufjs: [], ws: [], 'socket.io': [], 'socket.io-client': [],
  hono: [], 'hono/cors': [], 'hono/logger': [], 'hono/http-exception': [], 'hono/client': [], 'hono/validator': ['hono/http-exception'], 'hono/cookie': [], '@hono/node-server': [], '@hono/zod-validator': ['hono/validator', 'zod'],
  pg: [], knex: ['pg'], kysely: [], 'drizzle-orm': [], 'drizzle-orm/pg-core': [], 'drizzle-orm/node-postgres': ['pg', 'drizzle-orm'], sequelize: ['pg'], 'reflect-metadata': [], typeorm: ['pg', 'reflect-metadata'], '@mikro-orm/core': [], '@mikro-orm/postgresql': ['@mikro-orm/core', 'pg'],
  '@prisma/orm-postgres/runtime': ['pg'], '@prisma/orm-postgres/static': [], '@prisma/orm-postgres/orm-client': [],
  mongodb: [], mongoose: [], redis: [],
  pino: [], '@prometheus-io/client': ['@opentelemetry/api'], opossum: [], '@opentelemetry/api': [], '@opentelemetry/sdk-trace-base': ['@opentelemetry/api'], '@opentelemetry/context-async-hooks': ['@opentelemetry/api'], hucre: [],
};
// Qué base de datos necesita cada paquete
const BASES = { pg: 'postgres', mongodb: 'mongo', mongoose: 'mongo', redis: 'redis' };
/** Las bases de datos que hay que arrancar para un programa @param {Record<string, string>} archivos @returns {string[]} */
export const basesDe = (archivos) => [...new Set([...usados(archivos).map((n) => BASES[n]), archivos['base.sql'] !== undefined && 'postgres', archivos['base.json'] !== undefined && 'mongo'].filter(Boolean))];
/** Con qué dirección se conecta el programa a cada una */
export const DIRECCIONES = { postgres: ['DATABASE_URL', 'postgres://postgres:secreto@localhost:5432/notas'], mongo: ['MONGODB_URI', 'mongodb://localhost:27017/notas?replicaSet=rs0'], redis: ['REDIS_URL', 'redis://localhost:6379'] };
export const archivoDe = (n) => n.replace(/^@/, '').replaceAll('/', '_') + '.js';
/** Los paquetes que nombra un programa entre comillas, con los que ellos necesitan. Así entra también `app.set('view engine', 'ejs')`.
 * @param {Record<string, string>} archivos @returns {string[]} */
export function usados(archivos) {
  const r = new Set(), mete = (n) => { if (!r.has(n)) { r.add(n); PAQUETES[n].forEach(mete); } };
  for (const [a, t] of Object.entries(archivos)) if (/[jt]s$/.test(a)) for (const m of t.matchAll(/(['"])([@\w./-]+)\1/g)) if (Object.hasOwn(PAQUETES, m[2])) mete(m[2]);
  return [...r];
}
