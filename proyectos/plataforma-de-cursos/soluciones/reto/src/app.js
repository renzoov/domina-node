// Las rutas. Ya están todas: llaman a src/cursos.js, y lo que aún no has escrito responde 501.
import express from 'express';
import * as cursos from './cursos.js';

export function crearApp({ db }) {
  const app = express();
  app.use(express.static('public'));                  // la página, ya hecha
  app.use(express.json());
  const usa = (nombre, args, listo) => async (req, res) => {
    if (!cursos[nombre]) return res.status(501).json({ error: `Falta escribir ${nombre}()` });
    const sale = await cursos[nombre](db, ...args(req));
    sale === null ? res.status(404).json({ error: 'No existe' }) : listo ? listo(res, sale) : res.json(sale ?? { listo: true });
  };
  const n = (v) => (/^\d{1,9}$/.test(v) ? Number(v) : 0);

  app.get('/personas', async (req, res) => res.json(await db.orm.public.Persona.select('id', 'nombre').orderBy((p) => p.id.asc()).all()));
  app.get('/cursos', usa('catalogo', (req) => [{ texto: String(req.query.texto ?? '') }]));
  app.post('/cursos', usa('crearCurso', (req) => [req.body], (res, c) => res.status(201).json(c)));
  app.get('/cursos/:id', usa('verCurso', (req) => [n(req.params.id)]));
  app.get('/cursos/:id/sin-empezar', usa('sinEmpezar', (req) => [n(req.params.id)]));
  app.get('/lecciones/:id', usa('leer', (req) => [n(req.params.id)]));
  app.put('/lecciones/:id/puesto', usa('mover', (req) => [n(req.params.id), req.body.puesto]));
  app.post('/personas/:id/cursos/:curso', usa('apuntar', (req) => [n(req.params.id), n(req.params.curso)]));
  app.get('/personas/:id/cursos/:curso/certificado', usa('certificado', (req) => [n(req.params.id), n(req.params.curso)]));
  app.post('/personas/:id/vistas/:leccion', usa('marcar', (req) => [n(req.params.id), n(req.params.leccion)]));
  app.get('/personas/:id/avance', usa('avance', (req) => [n(req.params.id)]));

  app.use((error, req, res, next) => {
    const estado = { NoExiste: 404, NoApuntada: 403, SinTerminar: 409 }[error.constructor.name] ?? (error.sqlState === '23505' ? 409 : 500);
    if (estado === 500) console.error(error);
    res.status(estado).json({ error: estado === 500 ? 'Algo falló' : estado === 409 ? 'Ya existe' : error.message });
  });
  return app;
}
