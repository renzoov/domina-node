import path from 'node:path';
import express from 'express';

const raiz = path.join(import.meta.dirname, '..');

export async function crearApp({ datos, admin, secreto, subidas }) {
  const app = express();
  app.set('views', path.join(raiz, 'views'));
  app.set('view engine', 'ejs');
  app.use(express.static(path.join(raiz, 'public')));

  app.use((req, res) => res.status(501).send('Todavía no hay blog'));

  return app;
}
