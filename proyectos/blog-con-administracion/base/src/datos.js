// Los datos del blog, en SQLite. Ya está hecho: míralo, pero no hace falta cambiarlo.
import { DatabaseSync } from 'node:sqlite';

const aSlug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'articulo';

export function crearDatos(archivo = ':memory:') {
  const db = new DatabaseSync(archivo);
  db.exec(`
    CREATE TABLE IF NOT EXISTS articulos (
      id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, titulo TEXT NOT NULL, cuerpo TEXT NOT NULL,
      etiquetas TEXT NOT NULL DEFAULT '[]', imagen TEXT, publicado INTEGER
    );
    CREATE TABLE IF NOT EXISTS comentarios (
      id INTEGER PRIMARY KEY, articulo INTEGER NOT NULL REFERENCES articulos ON DELETE CASCADE,
      nombre TEXT NOT NULL, texto TEXT NOT NULL, aprobado INTEGER NOT NULL DEFAULT 0
    );`);
  const sale = (a) => a && { ...a, etiquetas: JSON.parse(a.etiquetas) };
  const uno = (sql, ...v) => db.prepare(sql).get(...v);
  const todos = (sql, ...v) => db.prepare(sql).all(...v);
  const haz = (sql, ...v) => db.prepare(sql).run(...v);
  let ultimo = 0;
  const ahora = () => (ultimo = Math.max(Date.now(), ultimo + 1));

  const datos = {
    /** Solo los publicados, primero el más nuevo. Con etiqueta, solo los suyos */
    publicados: ({ etiqueta } = {}) => todos('SELECT * FROM articulos WHERE publicado IS NOT NULL ORDER BY publicado DESC').map(sale).filter((a) => !etiqueta || a.etiquetas.includes(etiqueta)),
    /** También devuelve borradores: mira `publicado` */
    porSlug: (slug) => sale(uno('SELECT * FROM articulos WHERE slug = ?', slug)),
    porId: (id) => sale(uno('SELECT * FROM articulos WHERE id = ?', id)),
    todos: () => todos('SELECT * FROM articulos ORDER BY id DESC').map(sale),
    /** Con id, cambia el que hay. Sin id, crea un borrador con un slug que no se repite */
    guardar({ id, titulo, cuerpo, etiquetas = [] }) {
      if (id) {
        haz('UPDATE articulos SET titulo = ?, cuerpo = ?, etiquetas = ? WHERE id = ?', titulo, cuerpo, JSON.stringify(etiquetas), id);
        return datos.porId(id);
      }
      let slug = aSlug(titulo), n = 1;
      while (uno('SELECT 1 FROM articulos WHERE slug = ?', slug)) slug = `${aSlug(titulo)}-${++n}`;
      return datos.porId(haz('INSERT INTO articulos (slug, titulo, cuerpo, etiquetas) VALUES (?, ?, ?, ?)', slug, titulo, cuerpo, JSON.stringify(etiquetas)).lastInsertRowid);
    },
    publicar: (id) => { haz('UPDATE articulos SET publicado = ? WHERE id = ? AND publicado IS NULL', ahora(), id); },
    retirar: (id) => { haz('UPDATE articulos SET publicado = NULL WHERE id = ?', id); },
    ponerImagen: (id, imagen) => { haz('UPDATE articulos SET imagen = ? WHERE id = ?', imagen, id); },
    borrar: (id) => { haz('DELETE FROM articulos WHERE id = ?', id); },

    /** Un comentario nuevo espera a que lo apruebes */
    comentar: (articulo, { nombre, texto }) => { haz('INSERT INTO comentarios (articulo, nombre, texto) VALUES (?, ?, ?)', articulo, nombre, texto); },
    comentarios: (articulo) => todos('SELECT * FROM comentarios WHERE articulo = ? AND aprobado = 1 ORDER BY id', articulo),
    pendientes: () => todos('SELECT c.*, a.titulo FROM comentarios c JOIN articulos a ON a.id = c.articulo WHERE aprobado = 0 ORDER BY c.id'),
    aprobar: (id) => { haz('UPDATE comentarios SET aprobado = 1 WHERE id = ?', id); },
    borrarComentario: (id) => { haz('DELETE FROM comentarios WHERE id = ?', id); },
  };
  return datos;
}
