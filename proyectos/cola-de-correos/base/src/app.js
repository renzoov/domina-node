import path from 'node:path';
import express from 'express';

export function crearApp({ cola }) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(express.static(path.join(import.meta.dirname, '../public')));
  app.use((req, res) => res.status(501).json({ error: 'Todavía no hay cola' }));
  return app;
}
