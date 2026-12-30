#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/08c153d80f13bac5552611b8ba897adb188383851a08861366aedeb9c11a4403/contract';
import endContract from '../../snapshots/08c153d80f13bac5552611b8ba897adb188383851a08861366aedeb9c11a4403/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/9ed61db12a82dfcb0b89660f58e3758f57077a0c19b21a61a51f24a8e43dc968/contract';
import startContract from '../../snapshots/9ed61db12a82dfcb0b89660f58e3758f57077a0c19b21a61a51f24a8e43dc968/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'cursos',
        columns: [
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('titulo', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'lecciones',
        columns: [
          col('curso_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('orden', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('texto', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('titulo', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'cursos',
        constraint: 'cursos_titulo_key',
        columns: ['titulo'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'lecciones',
        constraint: 'lecciones_curso_id_orden_key',
        columns: ['curso_id', 'orden'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'lecciones',
        index: 'lecciones_curso_id_idx_647fc86e',
        columns: ['curso_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'lecciones',
        foreignKey: {
          name: 'lecciones_curso_id_fkey',
          columns: ['curso_id'],
          references: { schema: 'public', table: 'cursos', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
