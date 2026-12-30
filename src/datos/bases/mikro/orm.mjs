import { MikroORM } from '@mikro-orm/postgresql';
import { Etiqueta, Nota, Persona } from './entidades.mjs';

export const orm = await MikroORM.init({
  clientUrl: process.env.DATABASE_URL,
  entities: [Persona, Nota, Etiqueta],
  // Enseña cada consulta que sale hacia PostgreSQL
  debug: ['query', 'query-params'],
  colors: false,
  logger: (texto) => /pg_database/.test(texto) || console.log(texto.replace('[query]', 'SQL:').replace(/ \[took.*/, '')),
});
