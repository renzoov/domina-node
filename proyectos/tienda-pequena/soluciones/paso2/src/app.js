import path from 'node:path';
import express from 'express';
import { euros } from './euros.js';

const raiz = path.join(import.meta.dirname, '..');

export function crearApp({ db }) {
  const app = express();
  app.set('views', path.join(raiz, 'views'));
  app.set('view engine', 'pug');
  app.use(express.static(path.join(raiz, 'public')));
  app.locals.euros = euros;                 // todas las vistas la tienen
  const producto = (slug) => db.prepare('SELECT * FROM productos WHERE slug = ?').get(slug);

  app.get('/', (req, res) => {
    const productos = db.prepare('SELECT * FROM productos ORDER BY nombre').all();
    res.render('catalogo', { productos });
  });
  app.get('/productos/:slug', (req, res, next) => {
    const p = producto(req.params.slug);
    p ? res.render('producto', { p }) : next();
  });

  app.use((req, res) => res.status(404).render('mensaje', { titulo: 'No está aquí' }));
  return app;
}
