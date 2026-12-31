import { DatabaseSync, type SQLOutputValue } from 'node:sqlite';

export interface Mensaje { id: number; sala: string; de: string; texto: string; creado: string }
export interface NuevoMensaje { sala: string; de: string; texto: string; clave: string }
export type Historial = ReturnType<typeof crearHistorial>;

// SQLite no sabe qué tipo tiene cada columna. Se convierte aquí, una vez, y el resto ya lo sabe
const aMensaje = (f: Record<string, SQLOutputValue>): Mensaje => ({
  id: Number(f.id), sala: String(f.sala), de: String(f.de), texto: String(f.texto), creado: String(f.creado),
});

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
    guarda({ sala, de, texto, clave }: NuevoMensaje): { nuevo: boolean; mensaje: Mensaje } {
      const r = db.prepare(`INSERT INTO mensajes (sala, de, texto, clave) VALUES (?, ?, ?, ?)
        ON CONFLICT DO NOTHING`).run(sala, de, texto, clave);
      const fila = db.prepare(`SELECT ${CAMPOS} FROM mensajes
        WHERE sala = ? AND de = ? AND clave = ?`).get(sala, de, clave);
      if (!fila) throw new Error('El mensaje no se guardó');
      return { nuevo: r.changes === 1, mensaje: aMensaje(fila) };
    },
    /** Los más recientes, o los anteriores a uno. Del más viejo al más nuevo */
    ultimos(sala: string, antes = Number.MAX_SAFE_INTEGER, cuantos = 30): Mensaje[] {
      const filas = db.prepare(`SELECT ${CAMPOS} FROM mensajes
        WHERE sala = ? AND id < ? ORDER BY id DESC LIMIT ?`).all(sala, antes, cuantos);
      return filas.map(aMensaje).reverse();
    },
    /** Lo que te perdiste desde uno */
    despuesDe(sala: string, id: number, cuantos = 200): Mensaje[] {
      const filas = db.prepare(`SELECT ${CAMPOS} FROM mensajes
        WHERE sala = ? AND id > ? ORDER BY id LIMIT ?`).all(sala, id, cuantos);
      return filas.map(aMensaje);
    },
    cierra: () => db.close(),
  };
}
