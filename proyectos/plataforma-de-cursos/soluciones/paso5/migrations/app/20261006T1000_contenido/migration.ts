#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/289bcbd4560f9bda3bdb0861d0f9b18aa4c18ebc5b7945e37cc30c2c65908240/contract';
import startContract from '../../snapshots/289bcbd4560f9bda3bdb0861d0f9b18aa4c18ebc5b7945e37cc30c2c65908240/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/dd619112d4452e647503d3454d70070d1df3528a52f14e022852d8085ed0cca8/contract';
import endContract from '../../snapshots/dd619112d4452e647503d3454d70070d1df3528a52f14e022852d8085ed0cca8/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      ...this.renameColumn({
        schema: 'public',
        table: 'lecciones',
        column: 'texto',
        to: 'contenido',
      }),
      this.addColumn({
        schema: 'public',
        table: 'lecciones',
        column: col('minutos', 'int4', {
          notNull: true,
          default: lit(5),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
