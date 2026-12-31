// La conexión: aplica las migraciones pendientes al abrir.
import { DataSource } from 'typeorm';
import { entidades } from './entidades.ts';
import { migraciones } from './migraciones.ts';

export const abrir = (url: string) => new DataSource({
  type: 'postgres', url, entities: entidades, migrations: migraciones, migrationsRun: true, invalidWhereValuesBehavior: { null: 'throw', undefined: 'throw' },
}).initialize();
