import path from 'node:path';
import express from 'express';

export function crearApp({ db, publica, ahora = Date.now }) {
  const app = express();
  app.use(express.static(path.join(import.meta.dirname, '../public')));
  app.use((req, res) => res.status(501).json({ error: 'Todavía no hay acortador' }));

  return app;
}
