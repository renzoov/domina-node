// La conexión. abrir(url) deja las tablas como dicen las entidades: cómodo para aprender. En producción, migraciones.
import { existsSync } from 'node:fs';
import { MikroORM } from '@mikro-orm/postgresql';
import { entidades } from './entidades.js';

const { Historial } = existsSync(new URL('historial.js', import.meta.url)) ? await import('./historial.js') : {};

export async function abrir(url) {
  const orm = await MikroORM.init({ clientUrl: url, entities: entidades, subscribers: Historial ? [new Historial()] : [] });
  await orm.schema.update();
  return orm;
}
