// Cómo se consigue cada cosa.
import type { Pool, PoolClient } from 'pg';
import type { Contexto } from './app.ts';
import { falla } from './errores.ts';
import type { Argumentos } from './esquema.ts';
import type { Persona, Pregunta, Respuesta } from './tablas.ts';

/** Una función de GraphQL: de quién cuelga, qué argumentos trae y qué devuelve. */
type Resolutor<Padre, Args, Sale> = (padre: Padre, args: Args, contexto: Contexto) => Sale | Promise<Sale>;
type DePregunta<Sale> = Resolutor<Pregunta, unknown, Sale>;
/** Con esto, cada función de abajo ya sabe qué recibe. No hay que escribirlo en cada una. */
type Resolutores = {
  Query: {
    pregunta: Resolutor<unknown, Argumentos['pregunta'], Pregunta | null>;
    preguntas: Resolutor<unknown, Argumentos['preguntas'], { nodos: Pregunta[]; siguiente: string | null }>;
  };
  Pregunta: {
    autor: DePregunta<Persona | null>;
    etiquetas: DePregunta<string[]>;
    respuestas: DePregunta<Respuesta[]>;
    aceptada: DePregunta<Respuesta | null>;
    miVoto: DePregunta<number>;
  };
  Respuesta: { autor: Resolutor<Respuesta, unknown, Persona | null> };
  Mutation: {
    preguntar: Resolutor<unknown, Argumentos['preguntar'], Pregunta>;
    responder: Resolutor<unknown, Argumentos['responder'], Respuesta>;
    votar: Resolutor<unknown, Argumentos['votar'], Pregunta>;
    aceptar: Resolutor<unknown, Argumentos['aceptar'], Pregunta>;
  };
};

// Un id que no es un número no existe: ni se pregunta
const aId = (t: string) => (/^\d{1,9}$/.test(t) ? Number(t) : 0);
const verPregunta = async (db: Pool, id: string) => {
  const { rows } = await db.query<Pregunta>('SELECT * FROM preguntas WHERE id = $1', [aId(id)]);
  return rows[0] ?? null;
};

/** Si vuelve sin lanzar, hay persona. `asserts` se lo cuenta a TypeScript. */
function exige(persona: Persona | null): asserts persona is Persona {
  if (!persona) throw falla('SIN_SESION', 'Entra primero');
}
/** La fila que tiene que haber: un INSERT … RETURNING siempre devuelve la suya. */
function una<Fila>([fila]: Fila[]): Fila {
  if (!fila) throw new Error('La consulta no devolvió ninguna fila');
  return fila;
}
const texto = (t: string, max: number, que: string) => {
  const limpio = t.trim();
  if (!limpio || limpio.length > max) throw falla('DATOS_INCORRECTOS', `${que}: entre 1 y ${max} letras`);
  return limpio;
};
async function transaccion<Sale>(db: Pool, hacer: (c: PoolClient) => Promise<Sale>): Promise<Sale> {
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
const aCursor = (f: Pregunta) => Buffer.from(JSON.stringify([f.votos, f.id])).toString('base64url');
const esPar = (x: unknown): x is [number, number] => Array.isArray(x) && x.length === 2 && x.every(Number.isInteger);
function deCursor(t: string): [votos: number, id: number] {
  try {
    const x: unknown = JSON.parse(Buffer.from(t, 'base64url').toString());
    if (esPar(x)) return x;
  } catch { /* no es nuestro */ }
  throw falla('DATOS_INCORRECTOS', 'Ese cursor no vale');
}

export const resolvers: Resolutores = {
  Query: {
    pregunta: (_, { id }, { db }) => verPregunta(db, id),
    async preguntas(_, { primeras, despues, etiqueta, orden }, { db }) {
      if (primeras < 1 || primeras > 50) throw falla('DATOS_INCORRECTOS', 'Pide entre 1 y 50');
      const [votos, id] = despues ? deCursor(despues) : [null, null];
      const VOTADAS = orden === 'VOTADAS';
      const sigue = VOTADAS ? '(p.votos, p.id) < ($4, $3)' : 'p.id < $3 AND $4::int IS NOT NULL';
      const datos = [primeras + 1, etiqueta?.toLowerCase() ?? null, id, votos];
      const { rows } = await db.query<Pregunta>(`
        SELECT p.* FROM preguntas p
        WHERE ($2::text IS NULL OR EXISTS (
            SELECT 1 FROM etiquetas e WHERE e.pregunta_id = p.id AND e.nombre = $2))
          AND ($3::int IS NULL OR ${sigue})
        ORDER BY ${VOTADAS ? 'p.votos DESC, p.id DESC' : 'p.id DESC'} LIMIT $1`, datos);
      const nodos = rows.slice(0, primeras), ultima = nodos.at(-1);
      // Se pide una de más: si llega, hay otra página
      return { nodos, siguiente: ultima && rows.length > primeras ? aCursor(ultima) : null };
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
        const { rows } = await x.query<Pregunta>(`INSERT INTO preguntas (persona_id, titulo, texto)
          VALUES ($1, $2, $3) RETURNING *`, [persona.id, t, c]);
        const p = una(rows);
        await x.query('INSERT INTO etiquetas SELECT $1, unnest($2::text[])', [p.id, nombres]);
        return p;
      });
    },
    async responder(_, { pregunta, texto: cuerpo }, { db, persona }) {
      exige(persona);
      const c = texto(cuerpo, 5000, 'El texto');
      if (!(await verPregunta(db, pregunta))) throw falla('NO_EXISTE', 'Esa pregunta no existe');
      const { rows } = await db.query<Respuesta>(`INSERT INTO respuestas (pregunta_id, persona_id, texto)
        VALUES ($1, $2, $3) RETURNING *`, [aId(pregunta), persona.id, c]);
      return una(rows);
    },
    async votar(_, { pregunta, valor }, { db, persona }) {
      exige(persona);
      if (![-1, 0, 1].includes(valor)) throw falla('DATOS_INCORRECTOS', 'El voto es 1, 0 o -1');
      return transaccion(db, async (x) => {
        // Se bloquea la pregunta: los votos entran de uno en uno, y la suma siempre cuadra
        const { rows: [p] } = await x.query<Pregunta>('SELECT * FROM preguntas WHERE id = $1 FOR UPDATE', [aId(pregunta)]);
        if (!p) throw falla('NO_EXISTE', 'Esa pregunta no existe');
        if (p.persona_id === persona.id) throw falla('NO_PUEDES', 'No puedes votar lo tuyo');
        const { rows: [viejo] } = await x.query<{ valor: number }>(`DELETE FROM votos
          WHERE persona_id = $1 AND pregunta_id = $2 RETURNING valor`, [persona.id, p.id]);
        if (valor) await x.query('INSERT INTO votos VALUES ($1, $2, $3)', [persona.id, p.id, valor]);
        const { rows } = await x.query<Pregunta>(`UPDATE preguntas SET votos = votos + $2
          WHERE id = $1 RETURNING *`, [p.id, valor - (viejo?.valor ?? 0)]);
        return una(rows);
      });
    },
    async aceptar(_, { respuesta }, { db, persona }) {
      exige(persona);
      const { rows: [r] } = await db.query<{ id: number; pregunta: number; de: number }>(`SELECT r.id, p.id AS pregunta, p.persona_id AS de
        FROM respuestas r JOIN preguntas p ON p.id = r.pregunta_id WHERE r.id = $1`, [aId(respuesta)]);
      if (!r) throw falla('NO_EXISTE', 'Esa respuesta no existe');
      if (r.de !== persona.id) throw falla('NO_PUEDES', 'Solo quien preguntó puede aceptar');
      const { rows } = await db.query<Pregunta>(`UPDATE preguntas SET aceptada_id = $2
        WHERE id = $1 RETURNING *`, [r.pregunta, r.id]);
      return una(rows);
    },
  },
};
