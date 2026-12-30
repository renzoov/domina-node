import { drizzle } from 'drizzle-orm/node-postgres';
import { and, asc, eq, exists } from 'drizzle-orm';
import * as schema from './drizzle-esquema.mjs';
const { notas, etiquetas, notasEtiquetas } = schema;

export function abrir(mirar = () => {}) {
  const db = drizzle(process.env.DATABASE_URL, { schema, logger: { logQuery: mirar } });
  return {
    async listar({ hecha, etiqueta } = {}) {
      const conEtiqueta = etiqueta && exists(db.select().from(notasEtiquetas).innerJoin(etiquetas, eq(etiquetas.id, notasEtiquetas.etiquetaId))
        .where(and(eq(notasEtiquetas.notaId, notas.id), eq(etiquetas.nombre, etiqueta))));
      const filas = await db.query.notas.findMany({
        columns: { id: true, texto: true },
        with: { persona: { columns: { nombre: true } }, etiquetas: { with: { etiqueta: true } } },
        where: and(hecha === undefined ? undefined : eq(notas.hecha, hecha), conEtiqueta || undefined),
        orderBy: asc(notas.id),
      });
      return filas.map((n) => ({ id: n.id, texto: n.texto, persona: n.persona?.nombre ?? null, etiquetas: n.etiquetas.map((e) => e.etiqueta.nombre).sort() }));
    },
    async crear({ texto, personaId }) {
      const [{ id }] = await db.insert(notas).values({ texto, personaId }).returning({ id: notas.id });
      return id;
    },
    cerrar: () => db.$client.end(),
  };
}
