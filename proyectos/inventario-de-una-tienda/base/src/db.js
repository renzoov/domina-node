// La conexión, y las migraciones de la carpeta migraciones/.
import { existsSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import * as schema from './esquema.js';

export const abrir = (url) => drizzle(url, { schema });
export async function migrar(db) {
  if (!existsSync('./migraciones/meta/_journal.json')) return console.log('Todavía no hay migraciones: npm run migracion -- --name productos');
  await migrate(db, { migrationsFolder: './migraciones' });
}
