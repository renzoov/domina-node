import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './esquema.mjs';

// Enseña cada consulta que sale hacia PostgreSQL
const logger = { logQuery: (sql, valores) => console.log('SQL:', sql, valores.length ? valores : '') };

export const db = drizzle(process.env.DATABASE_URL, { schema, logger });
export const cerrar = () => db.$client.end();
