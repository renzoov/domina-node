import path from 'node:path';
import express from 'express';
import { engine } from 'express-handlebars';
import * as helpers from './helpers.js';

const raiz = path.join(import.meta.dirname, '..');

export function crearApp({ db, ahora = () => new Date() }) {
  const app = express();
  app.engine('handlebars', engine({ helpers }));
  app.set('view engine', 'handlebars');
  app.set('views', path.join(raiz, 'views'));
  app.use(express.static(path.join(raiz, 'public')));

  app.get('/', (req, res) => {
    res.render('gastos', { titulo: 'Mis gastos' });
  });

  app.use((req, res) => res.status(404).render('mensaje', { titulo: 'No está aquí' }));
  return app;
}
