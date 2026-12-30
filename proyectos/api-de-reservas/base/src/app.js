import express from 'express';

export function crearApp({ db, ahora }) {
  const app = express();
  app.use((req, res) => res.status(501).json({ error: { codigo: 'pendiente', mensaje: 'Todavía no hay API' } }));
  return app;
}
