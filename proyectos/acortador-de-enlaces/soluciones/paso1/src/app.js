import path from 'node:path';
import express from 'express';

const falla = (estado, mensaje) => Object.assign(new Error(mensaje), { estado });

/** Solo direcciones web, y bien escritas */
function leeUrl(texto) {
  const url = typeof texto === 'string' && texto.length <= 2000 ? URL.parse(texto.trim()) : null;
  if (!url || !['http:', 'https:'].includes(url.protocol)) {
    throw falla(400, 'Escribe una dirección que empiece por http:// o https://');
  }
  if (url.username || url.password) throw falla(400, 'La dirección no puede llevar usuario ni contraseña');
  return url.href;
}

export function crearApp({ db, publica, ahora = Date.now }) {
  const app = express();
  app.use(express.static(path.join(import.meta.dirname, '../public')));
  app.use(express.json());
  const uno = db.prepare('SELECT * FROM enlaces WHERE codigo = ?');
  const mete = db.prepare('INSERT INTO enlaces (codigo, url) VALUES (?, ?)');

  app.post('/enlaces', (req, res) => {
    const url = leeUrl(req.body?.url);
    const codigo = Math.random().toString(36).slice(2, 8);     // en el paso 2, uno mejor
    mete.run(codigo, url);
    res.status(201).json({ codigo, corto: `${publica}/${codigo}`, url });
  });

  app.get('/:codigo', (req, res) => {
    const e = uno.get(req.params.codigo);
    if (!e) throw falla(404, 'No existe ese enlace');
    res.redirect(302, e.url);
  });

  app.use((req, res) => res.status(404).json({ error: 'No existe esa dirección' }));
  app.use((error, req, res, next) => {
    const estado = error.estado ?? error.status ?? 500;
    if (estado >= 500) console.error(error);
    res.status(estado).json({ error: estado >= 500 ? 'Algo falló' : error.message });
  });
  return app;
}
