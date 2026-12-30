#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/9ed61db12a82dfcb0b89660f58e3758f57077a0c19b21a61a51f24a8e43dc968/contract';
import endContract from '../../snapshots/9ed61db12a82dfcb0b89660f58e3758f57077a0c19b21a61a51f24a8e43dc968/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'personas',
        columns: [
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('nombre', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'personas',
        constraint: 'personas_nombre_key',
        columns: ['nombre'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
