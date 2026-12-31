// Cómo se consigue cada cosa.
import { falla } from './errores.js';

// Un id que no es un número no existe: ni se pregunta
const aId = (t) => (/^\d{1,9}$/.test(t) ? Number(t) : 0);
const verPregunta = async (db, id) => {
  const { rows } = await db.query('SELECT * FROM preguntas WHERE id = $1', [aId(id)]);
  return rows[0] ?? null;
};

const exige = (persona) => {
  if (!persona) throw falla('SIN_SESION', 'Entra primero');
};
const texto = (t, max, que) => {
  const limpio = t.trim();
  if (!limpio || limpio.length > max) throw falla('DATOS_INCORRECTOS', `${que}: entre 1 y ${max} letras`);
  return limpio;
};
async function transaccion(db, hacer) {
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    const sale = await hacer(c);
    await c.query('COMMIT');
    return sale;
  } catch (error) {
    await c.query('ROLLBACK');
    throw error;
  } finally {
    c.release();
  }
}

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
    aceptada: (p, _, { cargadores }) => (p.aceptada_id ? cargadores.respuesta.load(p.aceptada_id) : null),
    miVoto: (p, _, { cargadores }) => cargadores.miVoto.load(p.id),
  },
  Respuesta: {
    autor: (r, _, { cargadores }) => cargadores.persona.load(r.persona_id),
  },
  Mutation: {
    async preguntar(_, { titulo, texto: cuerpo, etiquetas }, { db, persona }) {
      exige(persona);
      const t = texto(titulo, 150, 'El título'), c = texto(cuerpo, 5000, 'El texto');
      const nombres = [...new Set(etiquetas.map((e) => texto(e, 30, 'Cada etiqueta').toLowerCase()))];
      if (nombres.length > 5) throw falla('DATOS_INCORRECTOS', 'Cinco etiquetas como mucho');
      return transaccion(db, async (x) => {
        const { rows: [p] } = await x.query(`INSERT INTO preguntas (persona_id, titulo, texto)
          VALUES ($1, $2, $3) RETURNING *`, [persona.id, t, c]);
        await x.query('INSERT INTO etiquetas SELECT $1, unnest($2::text[])', [p.id, nombres]);
        return p;
      });
    },
    async responder(_, { pregunta, texto: cuerpo }, { db, persona }) {
      exige(persona);
      const c = texto(cuerpo, 5000, 'El texto');
      if (!(await verPregunta(db, pregunta))) throw falla('NO_EXISTE', 'Esa pregunta no existe');
      const { rows: [r] } = await db.query(`INSERT INTO respuestas (pregunta_id, persona_id, texto)
        VALUES ($1, $2, $3) RETURNING *`, [aId(pregunta), persona.id, c]);
      return r;
    },
    async votar(_, { pregunta, valor }, { db, persona }) {
      exige(persona);
      if (![-1, 0, 1].includes(valor)) throw falla('DATOS_INCORRECTOS', 'El voto es 1, 0 o -1');
      return transaccion(db, async (x) => {
        // Se bloquea la pregunta: los votos entran de uno en uno, y la suma siempre cuadra
        const { rows: [p] } = await x.query('SELECT * FROM preguntas WHERE id = $1 FOR UPDATE', [aId(pregunta)]);
        if (!p) throw falla('NO_EXISTE', 'Esa pregunta no existe');
        if (p.persona_id === persona.id) throw falla('NO_PUEDES', 'No puedes votar lo tuyo');
        const { rows: [viejo] } = await x.query(`DELETE FROM votos
          WHERE persona_id = $1 AND pregunta_id = $2 RETURNING valor`, [persona.id, p.id]);
        if (valor) await x.query('INSERT INTO votos VALUES ($1, $2, $3)', [persona.id, p.id, valor]);
        const { rows: [queda] } = await x.query(`UPDATE preguntas SET votos = votos + $2
          WHERE id = $1 RETURNING *`, [p.id, valor - (viejo?.valor ?? 0)]);
        return queda;
      });
    },
    async aceptar(_, { respuesta }, { db, persona }) {
      exige(persona);
      const { rows: [r] } = await db.query(`SELECT r.id, p.id AS pregunta, p.persona_id AS de
        FROM respuestas r JOIN preguntas p ON p.id = r.pregunta_id WHERE r.id = $1`, [aId(respuesta)]);
      if (!r) throw falla('NO_EXISTE', 'Esa respuesta no existe');
      if (r.de !== persona.id) throw falla('NO_PUEDES', 'Solo quien preguntó puede aceptar');
      const { rows: [p] } = await db.query(`UPDATE preguntas SET aceptada_id = $2
        WHERE id = $1 RETURNING *`, [r.pregunta, r.id]);
      return p;
    },
  },
};
