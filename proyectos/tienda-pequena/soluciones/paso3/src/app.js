import path from 'node:path';
import express from 'express';
import { z } from 'zod';
import { anadir, daCarrito, leeCarrito, ver } from './carrito.js';
import { euros } from './euros.js';

const raiz = path.join(import.meta.dirname, '..');
const Unidades = z.coerce.number().int().min(1).max(99);

export function crearApp({ db }) {
  const app = express();
  app.set('views', path.join(raiz, 'views'));
  app.set('view engine', 'pug');
  app.use(express.static(path.join(raiz, 'public')));
  app.locals.euros = euros;                 // todas las vistas la tienen
  const producto = (slug) => db.prepare('SELECT * FROM productos WHERE slug = ?').get(slug);

  const formulario = express.urlencoded();
  app.use(leeCarrito, (req, res, next) => {
    res.locals.cuantos = ver(db, req.carrito).cuantos;
    next();
  });

  app.get('/', (req, res) => {
    const productos = db.prepare('SELECT * FROM productos ORDER BY nombre').all();
    res.render('catalogo', { productos });
  });
  app.get('/productos/:slug', (req, res, next) => {
    const p = producto(req.params.slug);
    p ? res.render('producto', { p }) : next();
  });

  app.get('/carrito', (req, res) => res.render('carrito', ver(db, req.carrito)));
  app.post('/carrito', formulario, (req, res) => {
    const p = producto(String(req.body?.producto));
    const n = Unidades.safeParse(req.body?.cantidad ?? 1);
    if (!p || !n.success) return res.status(400).render('mensaje', { titulo: 'Eso no se puede añadir' });
    anadir(db, daCarrito(req, res), p.slug, n.data);
    res.redirect(303, '/carrito');
  });

  app.use((req, res) => res.status(404).render('mensaje', { titulo: 'No está aquí' }));
  return app;
}
