import path from 'node:path';
import express from 'express';
import { codigoNuevo } from './codigos.js';

const falla = (estado, mensaje) => Object.assign(new Error(mensaje), { estado });
const RESERVADOS = new Set(['api', 'admin', 'enlaces']);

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
  const mete = db.prepare(`INSERT INTO enlaces (codigo, url, caduca) VALUES (?, ?, ?)
    ON CONFLICT DO NOTHING`);

  /** Lo guarda con un código libre. Si ese ya existe, prueba con otro */
  function guarda(url, alias, caduca) {
    if (alias !== undefined) {
      if (typeof alias !== 'string' || !/^[\w-]{3,40}$/.test(alias)) {
        throw falla(400, 'El nombre lleva de 3 a 40 letras, números o guiones');
      }
      if (RESERVADOS.has(alias.toLowerCase())) throw falla(409, 'Ese nombre no se puede usar');
      if (!mete.run(alias, url, caduca).changes) throw falla(409, 'Ese nombre ya está en uso');
      return alias;
    }
    for (let i = 0; i < 10; i++) {
      const codigo = codigoNuevo();
      if (mete.run(codigo, url, caduca).changes) return codigo;
    }
    throw new Error('No encuentro un código libre');
  }

  app.post('/enlaces', (req, res) => {
    const url = leeUrl(req.body?.url), codigo = guarda(url, req.body.alias, null);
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
