import pg from 'pg';
import { Kysely, PostgresDialect, sql } from 'kysely';

export function abrir(mirar = () => {}) {
  const db = new Kysely({
    dialect: new PostgresDialect({ pool: new pg.Pool({ connectionString: process.env.DATABASE_URL }) }),
    log: (e) => mirar(e.query.sql),
  });
  const etiquetasDe = (eb) => eb.selectFrom('notas_etiquetas as ne').innerJoin('etiquetas as e', 'e.id', 'ne.etiqueta_id')
    .whereRef('ne.nota_id', '=', 'n.id');
  return {
    async listar({ hecha, etiqueta } = {}) {
      return db.selectFrom('notas as n').leftJoin('personas as p', 'p.id', 'n.persona_id')
        .select((eb) => ['n.id', 'n.texto', 'p.nombre as persona', sql`ARRAY(${etiquetasDe(eb).select('e.nombre').orderBy('e.nombre')})`.as('etiquetas')])
        .$if(hecha !== undefined, (q) => q.where('n.hecha', '=', hecha))
        .$if(!!etiqueta, (q) => q.where((eb) => eb.exists(etiquetasDe(eb).select('e.id').where('e.nombre', '=', etiqueta))))
        .orderBy('n.id').execute();
    },
    async crear({ texto, personaId }) {
      const { id } = await db.insertInto('notas').values({ texto, persona_id: personaId }).returning('id').executeTakeFirstOrThrow();
      return id;
    },
    cerrar: () => db.destroy(),
  };
}
