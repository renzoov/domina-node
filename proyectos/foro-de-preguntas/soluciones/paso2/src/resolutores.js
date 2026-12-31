// Cómo se consigue cada cosa.
import { falla } from './errores.js';

// Un id que no es un número no existe: ni se pregunta
const aId = (t) => (/^\d{1,9}$/.test(t) ? Number(t) : 0);
const verPregunta = async (db, id) => {
  const { rows } = await db.query('SELECT * FROM preguntas WHERE id = $1', [aId(id)]);
  return rows[0] ?? null;
};

export const resolvers = {
  Query: {
    pregunta: (_, { id }, { db }) => verPregunta(db, id),
    async preguntas(_, { primeras }, { db }) {
      if (primeras < 1 || primeras > 50) throw falla('DATOS_INCORRECTOS', 'Pide entre 1 y 50');
      const sql = 'SELECT * FROM preguntas ORDER BY id DESC LIMIT $1';
      return { nodos: (await db.query(sql, [primeras])).rows };
    },
  },
  Pregunta: {
    autor: (p, _, { cargadores }) => cargadores.persona.load(p.persona_id),
    etiquetas: (p, _, { cargadores }) => cargadores.etiquetasDe.load(p.id),
    respuestas: (p, _, { cargadores }) => cargadores.respuestasDe.load(p.id),
  },
  Respuesta: {
    autor: (r, _, { cargadores }) => cargadores.persona.load(r.persona_id),
  },
};
