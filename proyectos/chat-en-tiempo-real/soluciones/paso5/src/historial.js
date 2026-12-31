import { DatabaseSync } from 'node:sqlite';

export function crearHistorial(archivo = ':memory:') {
  const db = new DatabaseSync(archivo);
  db.exec(`CREATE TABLE IF NOT EXISTS mensajes (
    id INTEGER PRIMARY KEY AUTOINCREMENT, sala TEXT NOT NULL, de TEXT NOT NULL, texto TEXT NOT NULL,
    clave TEXT NOT NULL, creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE (sala, de, clave)
  );
  CREATE INDEX IF NOT EXISTS por_sala ON mensajes (sala, id);`);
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
    cierra: () => db.close(),
  };
}
