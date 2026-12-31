import path from 'node:path';
import express from 'express';

const raiz = path.join(import.meta.dirname, '..');

export function crearApp({ db }) {
  const app = express();
  app.set('views', path.join(raiz, 'views'));
  app.set('view engine', 'pug');
  app.use(express.static(path.join(raiz, 'public')));

  app.get('/', (req, res) => {
    res.render('catalogo');
  });

  app.use((req, res) => res.status(404).render('mensaje', { titulo: 'No está aquí' }));
  return app;
}
