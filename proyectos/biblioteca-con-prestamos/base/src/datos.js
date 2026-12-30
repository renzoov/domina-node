// La conexión. Ya está hecha: aplica las migraciones pendientes al abrir.
import { DataSource } from 'typeorm';
import { entidades } from './entidades.js';
import { migraciones } from './migraciones.js';

export const abrir = (url) => new DataSource({
  type: 'postgres', url, entities: entidades, migrations: migraciones, migrationsRun: true, invalidWhereValuesBehavior: { null: 'throw', undefined: 'throw' },
}).initialize();
