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

// El cursor dice dónde te quedaste: los votos y el id de la última. Quien lo recibe no tiene que entenderlo
const aCursor = (f) => Buffer.from(JSON.stringify([f.votos, f.id])).toString('base64url');
function deCursor(t) {
  try {
    const x = JSON.parse(Buffer.from(t, 'base64url').toString());
    if (Array.isArray(x) && x.length === 2 && x.every(Number.isInteger)) return x;
  } catch { /* no es nuestro */ }
  throw falla('DATOS_INCORRECTOS', 'Ese cursor no vale');
}

export const resolvers = {
  Query: {
    pregunta: (_, { id }, { db }) => verPregunta(db, id),
    async preguntas(_, { primeras, despues, etiqueta, orden }, { db }) {
      if (primeras < 1 || primeras > 50) throw falla('DATOS_INCORRECTOS', 'Pide entre 1 y 50');
      const [votos, id] = despues ? deCursor(despues) : [null, null];
      const VOTADAS = orden === 'VOTADAS';
      const sigue = VOTADAS ? '(p.votos, p.id) < ($4, $3)' : 'p.id < $3 AND $4::int IS NOT NULL';
      const datos = [primeras + 1, etiqueta?.toLowerCase() ?? null, id, votos];
      const { rows } = await db.query(`
        SELECT p.* FROM preguntas p
        WHERE ($2::text IS NULL OR EXISTS (
            SELECT 1 FROM etiquetas e WHERE e.pregunta_id = p.id AND e.nombre = $2))
          AND ($3::int IS NULL OR ${sigue})
        ORDER BY ${VOTADAS ? 'p.votos DESC, p.id DESC' : 'p.id DESC'} LIMIT $1`, datos);
      const nodos = rows.slice(0, primeras);                    // se pide una de más: si llega, hay otra página
      return { nodos, siguiente: rows.length > primeras ? aCursor(nodos.at(-1)) : null };
    },
  },
  Pregunta: {
    autor: (p, _, { cargadores }) => cargadores.persona.load(p.persona_id),
    etiquetas: (p, _, { cargadores }) => cargadores.etiquetasDe.load(p.id),
    respuestas: (p, _, { cargadores }) => cargadores.respuestasDe.load(p.id),
    aceptada: (p, _, { cargadores }) => (p.aceptada_id ? cargadores.respuesta.load(p.aceptada_id) : null),
    miVoto: (p, _, { cargadores }) => cargadores.miVoto.load(p.id),
    editada: (p) => p.editada?.toISOString() ?? null,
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
    async editar(_, { pregunta, titulo, texto: cuerpo }, { db, persona }) {
      exige(persona);
      const t = titulo == null ? null : texto(titulo, 150, 'El título');
      const c = cuerpo == null ? null : texto(cuerpo, 5000, 'El texto');
      if (t === null && c === null) throw falla('DATOS_INCORRECTOS', 'Di qué cambia: el título o el texto');
      const { rows: [p] } = await db.query(`UPDATE preguntas
        SET titulo = coalesce($3, titulo), texto = coalesce($4, texto), editada = now()
        WHERE id = $1 AND persona_id = $2 RETURNING *`, [aId(pregunta), persona.id, t, c]);
      if (p) return p;
      if (await verPregunta(db, pregunta)) throw falla('NO_PUEDES', 'Solo quien preguntó puede cambiarla');
      throw falla('NO_EXISTE', 'Esa pregunta no existe');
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
