// Juntan lo que se pide por separado y lo buscan de una vez. Se crean nuevos en cada petición.
import DataLoader from 'dataloader';
import type { Pool } from 'pg';
import type { Etiqueta, Persona, Respuesta } from './tablas.ts';

export type Cargadores = ReturnType<typeof crearCargadores>;

export function crearCargadores(db: Pool, persona: Persona | null) {
  // Sirven para cualquier fila, con una condición: que tenga la columna por la que se busca
  const uno = <Fila extends { id: number }>(sql: string) => new DataLoader<number, Fila | null>(async (ids) => {
    const { rows } = await db.query<Fila>(sql, [ids]);
    const porId = new Map(rows.map((f) => [f.id, f]));
    return ids.map((id) => porId.get(id) ?? null);
  });
  const varios = <Fila extends { pregunta_id: number }, Valor>(sql: string, valor: (f: Fila) => Valor) => (
    new DataLoader<number, Valor[]>(async (ids) => {
      const { rows } = await db.query<Fila>(sql, [ids]);
      const grupos = Map.groupBy(rows, (f) => f.pregunta_id);
      return ids.map((id) => (grupos.get(id) ?? []).map(valor));
    }));
  return {
    persona: uno<Persona>('SELECT id, nombre FROM personas WHERE id = ANY($1)'),
    respuestasDe: varios('SELECT * FROM respuestas WHERE pregunta_id = ANY($1) ORDER BY id', (f: Respuesta) => f),
    etiquetasDe: varios('SELECT * FROM etiquetas WHERE pregunta_id = ANY($1) ORDER BY nombre', (f: Etiqueta) => f.nombre),
    respuesta: uno<Respuesta>('SELECT * FROM respuestas WHERE id = ANY($1)'),
    miVoto: new DataLoader<number, number>(async (ids) => {
      if (!persona) return ids.map(() => 0);
      const { rows } = await db.query<{ pregunta_id: number; valor: number }>(`SELECT pregunta_id, valor FROM votos
        WHERE persona_id = $2 AND pregunta_id = ANY($1)`, [ids, persona.id]);
      const mios = new Map(rows.map((f) => [f.pregunta_id, f.valor]));
      return ids.map((id) => mios.get(id) ?? 0);
    }),
  };
}
