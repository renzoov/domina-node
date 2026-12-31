// Juntan lo que se pide por separado y lo buscan de una vez. Se crean nuevos en cada petición.
import DataLoader from 'dataloader';

export function crearCargadores(db, persona) {
  const uno = (sql) => new DataLoader(async (ids) => {
    const { rows } = await db.query(sql, [ids]);
    const porId = new Map(rows.map((f) => [f.id, f]));
    return ids.map((id) => porId.get(id) ?? null);
  });
  const varios = (sql, valor = (f) => f) => new DataLoader(async (ids) => {
    const { rows } = await db.query(sql, [ids]);
    const grupos = Map.groupBy(rows, (f) => f.pregunta_id);
    return ids.map((id) => (grupos.get(id) ?? []).map(valor));
  });
  return {
    persona: uno('SELECT id, nombre FROM personas WHERE id = ANY($1)'),
    respuestasDe: varios('SELECT * FROM respuestas WHERE pregunta_id = ANY($1) ORDER BY id'),
    etiquetasDe: varios('SELECT * FROM etiquetas WHERE pregunta_id = ANY($1) ORDER BY nombre', (f) => f.nombre),
    respuesta: uno('SELECT * FROM respuestas WHERE id = ANY($1)'),
    miVoto: new DataLoader(async (ids) => {
      if (!persona) return ids.map(() => 0);
      const { rows } = await db.query(`SELECT pregunta_id, valor FROM votos
        WHERE persona_id = $2 AND pregunta_id = ANY($1)`, [ids, persona.id]);
      const mios = new Map(rows.map((f) => [f.pregunta_id, f.valor]));
      return ids.map((id) => mios.get(id) ?? 0);
    }),
  };
}
