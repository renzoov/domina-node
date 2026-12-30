// El contrato: abrir(mirar) → { listar, crear, cerrar }. mirar(texto) recibe cada consulta que sale.
import pg from 'pg';

export function abrir(mirar = () => {}) {
  const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const consulta = (texto, valores) => { mirar(texto); return db.query(texto, valores); };
  return {
    async listar({ hecha, etiqueta } = {}) {
      const { rows } = await consulta(`
        SELECT n.id, n.texto, p.nombre AS persona,
               ARRAY(SELECT e.nombre FROM notas_etiquetas ne JOIN etiquetas e ON e.id = ne.etiqueta_id
                     WHERE ne.nota_id = n.id ORDER BY e.nombre) AS etiquetas
        FROM notas n LEFT JOIN personas p ON p.id = n.persona_id
        WHERE ($1::boolean IS NULL OR n.hecha = $1)
          AND ($2::text IS NULL OR EXISTS (SELECT 1 FROM notas_etiquetas ne JOIN etiquetas e ON e.id = ne.etiqueta_id
                                           WHERE ne.nota_id = n.id AND e.nombre = $2))
        ORDER BY n.id`, [hecha ?? null, etiqueta ?? null]);
      return rows;
    },
    async crear({ texto, personaId }) {
      const { rows } = await consulta('INSERT INTO notas (texto, persona_id) VALUES ($1, $2) RETURNING id', [texto, personaId]);
      return rows[0].id;
    },
    cerrar: () => db.end(),
  };
}
