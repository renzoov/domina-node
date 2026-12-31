// La conexión, y las migraciones de la carpeta migraciones/.
import { drizzle, type NodePgQueryResultHKT } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { PgDatabase } from 'drizzle-orm/pg-core';
import * as schema from './esquema.ts';

export const abrir = (url: string) => drizzle(url, { schema });
export type Conexion = ReturnType<typeof abrir>;
/** Vale la conexión y también una transacción: las dos saben hacer consultas. */
export type Base = PgDatabase<NodePgQueryResultHKT, typeof schema>;

export const migrar = (db: Conexion) => migrate(db, { migrationsFolder: './migraciones' });
