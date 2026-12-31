// Las tablas y unos datos de ejemplo. Ya está hecho.
export const crearTablas = (db) => db.query(`
  CREATE TABLE IF NOT EXISTS personas (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, nombre text NOT NULL UNIQUE, token text NOT NULL UNIQUE);
  CREATE TABLE IF NOT EXISTS preguntas (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, persona_id int NOT NULL REFERENCES personas,
    titulo text NOT NULL, texto text NOT NULL, votos int NOT NULL DEFAULT 0, aceptada_id int
  );
  CREATE TABLE IF NOT EXISTS respuestas (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, pregunta_id int NOT NULL REFERENCES preguntas,
    persona_id int NOT NULL REFERENCES personas, texto text NOT NULL
  );
  CREATE TABLE IF NOT EXISTS etiquetas (pregunta_id int NOT NULL REFERENCES preguntas, nombre text NOT NULL, PRIMARY KEY (pregunta_id, nombre));
  CREATE TABLE IF NOT EXISTS votos (
    persona_id int NOT NULL REFERENCES personas, pregunta_id int NOT NULL REFERENCES preguntas,
    valor int NOT NULL CHECK (valor IN (-1, 1)), PRIMARY KEY (persona_id, pregunta_id)
  );
  CREATE INDEX IF NOT EXISTS por_pregunta ON respuestas (pregunta_id);
  CREATE INDEX IF NOT EXISTS por_etiqueta ON etiquetas (nombre, pregunta_id);
  CREATE INDEX IF NOT EXISTS por_votos ON preguntas (votos DESC, id DESC);
  ALTER TABLE preguntas ADD COLUMN IF NOT EXISTS editada timestamptz;`);

/** Tres personas (sus tokens: ana-secreto, luis-secreto, eva-secreto) y unas preguntas. */
export async function deEjemplo(db) {
  if ((await db.query('SELECT 1 FROM personas LIMIT 1')).rowCount) return;
  await db.query(`
    INSERT INTO personas (nombre, token) VALUES ('Ana', 'ana-secreto'), ('Luis', 'luis-secreto'), ('Eva', 'eva-secreto');
    INSERT INTO preguntas (persona_id, titulo, texto) VALUES
      (1, '¿Qué es un cierre?', 'He leído tres definiciones y ninguna me sirve.'),
      (2, '¿Por qué await no espera en forEach?', 'Con un for normal sí funciona.'),
      (1, '¿Cómo comparo dos fechas?', 'Con === siempre sale falso.');
    INSERT INTO respuestas (pregunta_id, persona_id, texto) VALUES
      (1, 2, 'Una función que recuerda las variables de donde nació.'), (1, 3, 'Piensa en una mochila.'), (2, 3, 'forEach no mira lo que devuelve tu función.');
    INSERT INTO etiquetas VALUES (1, 'funciones'), (2, 'async'), (2, 'funciones'), (3, 'fechas');`);
}

/** La persona del token «Authorization: Bearer …», o null. */
export async function quienEs(db, cabecera = '') {
  const token = /^Bearer ([\w-]+)$/.exec(cabecera)?.[1];
  return (token && (await db.query('SELECT id, nombre FROM personas WHERE token = $1', [token])).rows[0]) || null;
}
