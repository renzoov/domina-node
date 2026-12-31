// Las preguntas a la base. El negocio vive en la hora de Madrid; la base guarda en UTC.
import { sql } from 'kysely';

const ZONA = 'Europe/Madrid';
// Cuándo empieza un mes allí. El final es el principio del siguiente, y no entra
const empieza = (mes, mas = 0) => sql`((${`${mes}-01`}::date + ${mas} * interval '1 month') AT TIME ZONE ${ZONA})`;

/** Los `cuantos` meses que acaban en `mes`, también los que no tuvieron ventas. */
export async function porMes(db, mes, cuantos = 12) {
  const { rows } = await sql`
    WITH meses AS (
      SELECT generate_series(${`${mes}-01`}::date - ${cuantos - 1} * interval '1 month',
        ${`${mes}-01`}::date, interval '1 month')::date AS mes
    ), sumas AS (
      SELECT date_trunc('month', creado, ${ZONA}) AT TIME ZONE ${ZONA} AS mes,
        sum(centimos) AS centimos, count(*) AS ventas
      FROM ventas
      WHERE NOT devuelta AND creado >= ${empieza(mes, 1 - cuantos)} AND creado < ${empieza(mes, 1)}
      GROUP BY 1
    )
    SELECT to_char(m.mes, 'YYYY-MM') AS mes,
      coalesce(s.centimos, 0)::int AS centimos, coalesce(s.ventas, 0)::int AS ventas,
           (coalesce(s.centimos, 0) - lag(coalesce(s.centimos, 0)) OVER (ORDER BY m.mes))::int AS cambio
    FROM meses m LEFT JOIN sumas s ON s.mes = m.mes
    ORDER BY m.mes`.execute(db);
  return rows;
}

/** Lo vendido de cada producto ese mes, y lo del mes anterior. */
export function porProducto(db, mes) {
  const deEste = sql`v.creado >= ${empieza(mes)}`;
  return db.selectFrom('ventas as v').innerJoin('productos as p', 'p.id', 'v.producto_id')
    .select([
      'p.nombre as producto',
      sql`coalesce(sum(v.cantidad) FILTER (WHERE ${deEste}), 0)::int`.as('unidades'),
      sql`coalesce(sum(v.centimos) FILTER (WHERE ${deEste}), 0)::int`.as('centimos'),
      sql`coalesce(sum(v.centimos) FILTER (WHERE NOT ${deEste}), 0)::int`.as('antes'),
    ])
    .where('v.devuelta', '=', false)
    .where('v.creado', '>=', empieza(mes, -1)).where('v.creado', '<', empieza(mes, 1))
    .groupBy('p.id').orderBy('centimos', 'desc').orderBy('p.nombre').execute();
}

/** Lo vendido en el mismo mes del año anterior, en céntimos. */
export async function haceUnAnio(db, mes) {
  const antes = `${Number(mes.slice(0, 4)) - 1}${mes.slice(4)}`;
  const { total } = await db.selectFrom('ventas').select(sql`coalesce(sum(centimos), 0)::int`.as('total'))
    .where('devuelta', '=', false).where('creado', '>=', empieza(antes)).where('creado', '<', empieza(antes, 1))
    .executeTakeFirstOrThrow();
  return { mes: antes, total };
}

/** Cada venta del mes, para el Excel. */
export function detalle(db, mes) {
  return db.selectFrom('ventas as v').innerJoin('productos as p', 'p.id', 'v.producto_id')
    .select(['v.id', 'v.creado', 'p.nombre as producto', 'v.cantidad', 'v.centimos'])
    .where('v.devuelta', '=', false)
    .where('v.creado', '>=', empieza(mes)).where('v.creado', '<', empieza(mes, 1))
    .orderBy('v.creado').orderBy('v.id').execute();
}
