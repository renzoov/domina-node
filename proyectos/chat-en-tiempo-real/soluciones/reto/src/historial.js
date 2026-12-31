import { DatabaseSync } from 'node:sqlite';

export function crearHistorial(archivo = ':memory:') {
  const db = new DatabaseSync(archivo);
  db.exec(`CREATE TABLE IF NOT EXISTS mensajes (
    id INTEGER PRIMARY KEY AUTOINCREMENT, sala TEXT NOT NULL, de TEXT NOT NULL, texto TEXT NOT NULL,
    clave TEXT NOT NULL, creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE (sala, de, clave)
  );
  CREATE INDEX IF NOT EXISTS por_sala ON mensajes (sala, id);
  CREATE TABLE IF NOT EXISTS leidos (
    sala TEXT NOT NULL, nombre TEXT NOT NULL, hasta INTEGER NOT NULL, PRIMARY KEY (sala, nombre)
  );`);
  const CAMPOS = 'id, sala, de, texto, creado';
  return {
    /** Si esa persona ya envió ese mensaje, devuelve el que hay */
    guarda({ sala, de, texto, clave }) {
      const r = db.prepare(`INSERT INTO mensajes (sala, de, texto, clave) VALUES (?, ?, ?, ?)
        ON CONFLICT DO NOTHING`).run(sala, de, texto, clave);
      const mensaje = db.prepare(`SELECT ${CAMPOS} FROM mensajes
        WHERE sala = ? AND de = ? AND clave = ?`).get(sala, de, clave);
      return { nuevo: r.changes === 1, mensaje: { ...mensaje } };
    },
    /** Los más recientes, o los anteriores a uno. Del más viejo al más nuevo */
    ultimos(sala, antes = Number.MAX_SAFE_INTEGER, cuantos = 30) {
      const filas = db.prepare(`SELECT ${CAMPOS} FROM mensajes
        WHERE sala = ? AND id < ? ORDER BY id DESC LIMIT ?`).all(sala, antes, cuantos);
      return filas.map((m) => ({ ...m })).reverse();
    },
    /** Lo que te perdiste desde uno */
    despuesDe(sala, id, cuantos = 200) {
      const filas = db.prepare(`SELECT ${CAMPOS} FROM mensajes
        WHERE sala = ? AND id > ? ORDER BY id LIMIT ?`).all(sala, id, cuantos);
      return filas.map((m) => ({ ...m }));
    },
    /** Apunta hasta dónde ha leído. Dice si es más que antes */
    lee(sala, nombre, id) {
      if (!Number.isSafeInteger(id)) return false;
      return db.prepare(`INSERT INTO leidos SELECT sala, ?, id FROM mensajes WHERE sala = ? AND id = ?
        ON CONFLICT DO UPDATE SET hasta = excluded.hasta WHERE excluded.hasta > hasta`)
        .run(nombre, sala, id).changes === 1;
    },
    leidos: (sala) => Object.fromEntries(db.prepare('SELECT nombre, hasta FROM leidos WHERE sala = ? ORDER BY nombre').all(sala).map((f) => [f.nombre, f.hasta])),
    cierra: () => db.close(),
  };
}
