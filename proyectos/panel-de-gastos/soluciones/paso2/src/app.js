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

  const gastos = () => db.prepare('SELECT * FROM gastos ORDER BY fecha DESC, id DESC').all();

  app.get('/', (req, res) => {
    const lista = gastos();
    const total = lista.reduce((s, g) => s + g.importe, 0);
    res.render('gastos', { titulo: 'Mis gastos', gastos: lista, total });
  });

  app.use((req, res) => res.status(404).render('mensaje', { titulo: 'No está aquí' }));
  return app;
}
