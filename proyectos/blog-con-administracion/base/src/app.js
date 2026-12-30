import path from 'node:path';
import express from 'express';

const raiz = path.join(import.meta.dirname, '..');

export async function crearApp({ datos, admin, secreto, subidas }) {
  const app = express();
  app.set('views', path.join(raiz, 'views'));
  app.set('view engine', 'ejs');
  app.use(express.static(path.join(raiz, 'public')));
  // Lo que está en app.locals lo ven todas las plantillas: <%= fecha(a.publicado) %>
  app.locals.fecha = (ms) => new Date(ms).toLocaleDateString('es', { dateStyle: 'long' });

  app.use((req, res) => res.status(501).send('Todavía no hay blog. Lo empiezas tú, en el paso 1.'));

  return app;
}
