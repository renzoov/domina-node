import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';

export const abrir = (url) => new Kysely({ dialect: new PostgresDialect({ pool: new pg.Pool({ connectionString: url }) }) });
