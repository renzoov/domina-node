import path from 'node:path';
import express from 'express';
import { crearCache } from './cache.js';
import { codigoNuevo } from './codigos.js';
import { crearLimite } from './limite.js';
import { crearContador } from './visitas.js';

const falla = (estado, mensaje) => Object.assign(new Error(mensaje), { estado });
const RESERVADOS = new Set(['api', 'admin', 'enlaces']);

/** Solo direcciones web, bien escritas y de otros sitios */
function leeUrl(texto, publica) {
  const url = typeof texto === 'string' && texto.length <= 2000 ? URL.parse(texto.trim()) : null;
  if (!url || !['http:', 'https:'].includes(url.protocol)) {
    throw falla(400, 'Escribe una dirección que empiece por http:// o https://');
  }
  if (url.username || url.password) throw falla(400, 'La dirección no puede llevar usuario ni contraseña');
  if (url.host === new URL(publica).host) {
    throw falla(400, 'Esa dirección ya es de este acortador');
  }
  return url.href;
}

const SIGNOS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapa = (t) => t.replace(/[&<>"']/g, (s) => SIGNOS[s]);
const paginaDe = ({ codigo, url }) => `<!doctype html>
<html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>A dónde lleva ${escapa(codigo)}</title>
<h1>Este enlace lleva a</h1>
<p><a href="${escapa(url)}" rel="noreferrer">${escapa(url)}</a></p>
</html>`;

export function crearApp({ db, publica, ahora = Date.now, limite = {} }) {
  const app = express();
  app.use(express.static(path.join(import.meta.dirname, '../public')));
  app.use(express.json());
  const uno = db.prepare('SELECT * FROM enlaces WHERE codigo = ?');
  const mete = db.prepare(`INSERT INTO enlaces (codigo, url, caduca) VALUES (?, ?, ?)
    ON CONFLICT DO NOTHING`);
  const visitas = crearContador({ db, ahora });
  app.locals.cierra = visitas.cierra;
  const cache = crearCache({ ahora });

  /** Lo guarda con un código libre. Si ese ya existe, prueba con otro */
  function guarda(url, alias, caduca) {
    if (alias !== undefined) {
      if (typeof alias !== 'string' || !/^[\w-]{3,40}$/.test(alias)) {
        throw falla(400, 'El nombre lleva de 3 a 40 letras, números o guiones');
      }
      if (RESERVADOS.has(alias.toLowerCase())) throw falla(409, 'Ese nombre no se puede usar');
      if (!mete.run(alias, url, caduca).changes) throw falla(409, 'Ese nombre ya está en uso');
      cache.quita(alias);
      return alias;
    }
    for (let i = 0; i < 10; i++) {
      const codigo = codigoNuevo();
      if (mete.run(codigo, url, caduca).changes) return codigo;
    }
    throw new Error('No encuentro un código libre');
  }

  app.post('/enlaces', crearLimite({ ...limite, ahora }), (req, res) => {
    const url = leeUrl(req.body?.url, publica), { alias, dias } = req.body;
    const vale = dias === undefined || (Number.isInteger(dias) && dias >= 1 && dias <= 365);
    if (!vale) throw falla(400, 'Los días van de 1 a 365');
    const caduca = dias ? ahora() + dias * 24 * 3600_000 : null;
    const codigo = guarda(url, alias, caduca);
    res.status(201).json({
      codigo, corto: `${publica}/${codigo}`, url,
      caduca: caduca && new Date(caduca).toISOString(),
    });
  });

  app.delete('/enlaces/:codigo', (req, res) => {
    const r = db.prepare('DELETE FROM enlaces WHERE codigo = ?').run(req.params.codigo);
    if (!r.changes) throw falla(404, 'No existe ese enlace');
    db.prepare('DELETE FROM visitas WHERE codigo = ?').run(req.params.codigo);
    cache.quita(req.params.codigo);
    res.status(204).end();
  });

  app.get('/enlaces/:codigo', (req, res) => {
    const e = uno.get(req.params.codigo);
    if (!e) throw falla(404, 'No existe ese enlace');
    visitas.vuelca();
    const dias = db.prepare('SELECT dia, cuantas FROM visitas WHERE codigo = ? ORDER BY dia')
      .all(e.codigo);
    const total = dias.reduce((s, d) => s + d.cuantas, 0);
    res.json({ codigo: e.codigo, url: e.url, visitas: total, dias });
  });

  app.get('/:codigo', (req, res) => {
    const mira = req.params.codigo.endsWith('+');
    const codigo = mira ? req.params.codigo.slice(0, -1) : req.params.codigo;
    let e = cache.toma(codigo);
    if (e === undefined) {
      e = uno.get(codigo) ?? null;       // también se recuerda lo que no existe
      cache.pon(codigo, e);
    }
    if (!e) throw falla(404, 'No existe ese enlace');
    if (e.caduca && e.caduca <= ahora()) throw falla(410, 'Ese enlace ha caducado');
    if (mira) return res.set('Cache-Control', 'private, no-store').send(paginaDe(e));
    if (req.method === 'GET') visitas.suma(e.codigo);
    res.set('Cache-Control', 'private, no-store').redirect(302, e.url);    // que cada visita pase por aquí
  });

  app.use((req, res) => res.status(404).json({ error: 'No existe esa dirección' }));
  app.use((error, req, res, next) => {
    const estado = error.estado ?? error.status ?? 500;
    if (estado >= 500) console.error(error);
    res.status(estado).json({ error: estado >= 500 ? 'Algo falló' : error.message });
  });
  return app;
}
