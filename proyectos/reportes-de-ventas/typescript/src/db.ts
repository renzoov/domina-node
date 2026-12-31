import { Kysely, PostgresDialect, type Generated } from 'kysely';
import pg from 'pg';

/** Las tablas y sus columnas, como en tablas.sql. Kysely revisa cada consulta con esto. */
export interface Tablas {
  productos: { id: Generated<number>; nombre: string };
  ventas: {
    id: Generated<number>;
    producto_id: number;
    cantidad: number;
    centimos: number;
    devuelta: Generated<boolean>;
    creado: Date;
  };
}
export type Base = Kysely<Tablas>;

export const abrir = (url: string): Base => new Kysely<Tablas>({ dialect: new PostgresDialect({ pool: new pg.Pool({ connectionString: url }) }) });
