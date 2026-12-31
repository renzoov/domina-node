import path from 'node:path';
import express from 'express';

const raiz = path.join(import.meta.dirname, '..');

export function crearApp({ db }) {
  const app = express();
  app.set('views', path.join(raiz, 'views'));
  app.set('view engine', 'pug');
  app.use(express.static(path.join(raiz, 'public')));
  app.use((req, res) => res.status(501).send('Todavía no hay tienda. La empiezas tú, en el paso 1.'));
  return app;
}
