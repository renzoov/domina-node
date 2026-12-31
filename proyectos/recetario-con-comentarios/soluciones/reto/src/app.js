// Las rutas. Ya están todas: llaman a src/recetas.js, y lo que aún no has escrito responde 501.
import express from 'express';
import * as recetas from './recetas.js';

const ESTADOS = { ValidationError: 400, CastError: 400, NoExiste: 404, Anticuada: 409, YaComentaste: 409 };

export function crearApp({ modelos }) {
  const app = express();
  app.use(express.static('public'));                  // la página, ya hecha
  app.use(express.json());
  const usa = (nombre, args, estado = 200) => async (req, res) => {
    if (!recetas[nombre]) return res.status(501).json({ error: `Falta escribir ${nombre}()` });
    const sale = await recetas[nombre](modelos, ...args(req));
    sale === null || sale === false ? res.status(404).json({ error: 'No existe' }) : res.status(estado).json(sale);
  };
  const lista = (v) => String(v ?? '').split(',').filter((x) => x.trim());

  app.get('/portada', usa('portada', () => [{ minimo: 1 }]));
  app.get('/personas', async (req, res) => res.json(await modelos.Persona.find().sort('nombre').lean()));
  app.get('/buscar', usa('buscar', (req) => [String(req.query.q ?? '')]));
  app.get('/cocinar', usa('conLoQueTengo', (req) => [lista(req.query.tengo)]));
  app.get('/recetas', async (req, res) => {
    const todas = modelos.Receta ? await modelos.Receta.find({}, 'titulo').sort('titulo').lean() : [];
    res.json(todas.map((r) => ({ id: r._id, titulo: r.titulo })));
  });
  app.post('/recetas', usa('crear', (req) => [req.body], 201));
  app.post('/compra', usa('compra', (req) => [req.body.recetas]));
  app.get('/recetas/:id', (req, res) => (Number(req.query.raciones) > 0 ? usa('para', () => [req.params.id, Number(req.query.raciones)]) : usa('ver', () => [req.params.id]))(req, res));
  app.patch('/recetas/:id', usa('cambiar', (req) => [req.params.id, req.body.version, req.body]));
  app.delete('/recetas/:id', usa('borrar', (req) => [req.params.id]));
  app.get('/recetas/:id/comentarios', usa('comentarios', (req) => [req.params.id, { despues: req.query.despues && String(req.query.despues) }]));
  app.post('/recetas/:id/comentarios', usa('comentar', (req) => [req.params.id, req.body], 201));

  app.use((error, req, res, next) => {
    const estado = ESTADOS[error.name] ?? ESTADOS[error.constructor.name] ?? 500;
    if (estado === 500) console.error(error);
    res.status(estado).json({ error: estado === 500 ? 'Algo falló' : error.errors ? Object.values(error.errors).map((e) => e.message) : error.message });
  });
  return app;
}
