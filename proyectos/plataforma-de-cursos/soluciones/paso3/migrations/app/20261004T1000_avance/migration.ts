#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/08c153d80f13bac5552611b8ba897adb188383851a08861366aedeb9c11a4403/contract';
import startContract from '../../snapshots/08c153d80f13bac5552611b8ba897adb188383851a08861366aedeb9c11a4403/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/289bcbd4560f9bda3bdb0861d0f9b18aa4c18ebc5b7945e37cc30c2c65908240/contract';
import endContract from '../../snapshots/289bcbd4560f9bda3bdb0861d0f9b18aa4c18ebc5b7945e37cc30c2c65908240/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'inscripciones',
        columns: [
          col('curso_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('desde', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('persona_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['persona_id', 'curso_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'vistas',
        columns: [
          col('leccion_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('persona_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['persona_id', 'leccion_id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inscripciones',
        index: 'inscripciones_curso_id_idx_647fc86e',
        columns: ['curso_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inscripciones',
        index: 'inscripciones_persona_id_idx_840c67e2',
        columns: ['persona_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vistas',
        index: 'vistas_leccion_id_idx_650c93db',
        columns: ['leccion_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vistas',
        index: 'vistas_persona_id_idx_840c67e2',
        columns: ['persona_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inscripciones',
        foreignKey: {
          name: 'inscripciones_curso_id_fkey',
          columns: ['curso_id'],
          references: { schema: 'public', table: 'cursos', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inscripciones',
        foreignKey: {
          name: 'inscripciones_persona_id_fkey',
          columns: ['persona_id'],
          references: { schema: 'public', table: 'personas', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vistas',
        foreignKey: {
          name: 'vistas_leccion_id_fkey',
          columns: ['leccion_id'],
          references: { schema: 'public', table: 'lecciones', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vistas',
        foreignKey: {
          name: 'vistas_persona_id_fkey',
          columns: ['persona_id'],
          references: { schema: 'public', table: 'personas', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
