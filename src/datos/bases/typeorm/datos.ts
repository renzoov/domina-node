import { DataSource } from 'typeorm';
import { Etiqueta, Nota, Persona } from './entidades.ts';

// Enseña cada consulta que sale hacia PostgreSQL
const callar = () => {};
const logger = {
  logQuery: (sql: string, valores?: unknown[]) => /version\(\)|current_schema/.test(sql) || console.log('SQL:', sql, valores?.length ? valores : ''),
  logQueryError: callar, logQuerySlow: callar, logSchemaBuild: callar, logMigration: callar, log: callar,
};

export const datos = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [Persona, Nota, Etiqueta],
  logging: true,
  logger,
});
await datos.initialize();
