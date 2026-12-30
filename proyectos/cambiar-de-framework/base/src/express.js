// La API que ya existe. Funciona, pero todo está mezclado: las reglas, los datos y Express.
import express from 'express';

export function crearExpress() {
  const tareas = new Map();
  let ultimo = 0;
  const falla = (res, estado, codigo, mensaje) => res.status(estado).json({ error: { codigo, mensaje } });
  const app = express();
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    if (!['GET', 'HEAD'].includes(req.method) && req.get('X-Clave') !== (process.env.CLAVE ?? 'secreta')) return falla(res, 401, 'sin_clave', 'Falta la clave, o no es esa');
    if (['POST', 'PATCH'].includes(req.method) && !req.is('application/json')) return falla(res, 415, 'tipo', 'El cuerpo debe ser application/json');
    next();
  });
  app.use(express.json({ limit: '100kb', strict: false }));

  app.get('/tareas', (req, res) => {
    const { hecha, pagina = '1' } = req.query;
    if ((hecha !== undefined && !['true', 'false'].includes(hecha)) || !/^[1-9]\d*$/.test(pagina)) return falla(res, 400, 'datos_incorrectos', 'La consulta no vale');
    const todas = [...tareas.values()].filter((t) => hecha === undefined || String(t.hecha) === hecha), p = Number(pagina);
    res.json({ tareas: todas.slice((p - 1) * 10, p * 10), total: todas.length, pagina: p });
  });

  app.get('/tareas/:id', (req, res) => {
    const t = tareas.get(req.params.id);
    t ? res.json(t) : falla(res, 404, 'no_existe', 'Esa tarea no existe');
  });

  const objeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const buenTitulo = (t) => typeof t === 'string' && t.trim().length >= 1 && t.trim().length <= 100;
  const soloEsas = (c) => Object.keys(c).every((k) => ['titulo', 'hecha'].includes(k));

  app.post('/tareas', (req, res) => {
    const c = req.body;
    if (!objeto(c) || !soloEsas(c) || !buenTitulo(c.titulo) || !['undefined', 'boolean'].includes(typeof c.hecha)) return falla(res, 400, 'datos_incorrectos', 'Revisa los datos');
    const t = { id: ++ultimo, titulo: c.titulo.trim(), hecha: c.hecha ?? false };
    tareas.set(String(t.id), t);
    res.status(201).location(`/tareas/${t.id}`).json(t);
  });

  app.patch('/tareas/:id', (req, res) => {
    const t = tareas.get(req.params.id), c = req.body;
    if (!t) return falla(res, 404, 'no_existe', 'Esa tarea no existe');
    if (!objeto(c) || !Object.keys(c).length || !soloEsas(c) || ('titulo' in c && !buenTitulo(c.titulo)) || ('hecha' in c && typeof c.hecha !== 'boolean')) return falla(res, 400, 'datos_incorrectos', 'Revisa los datos');
    if ('titulo' in c) t.titulo = c.titulo.trim();
    if ('hecha' in c) t.hecha = c.hecha;
    res.json(t);
  });

  app.delete('/tareas/:id', (req, res) => {
    if (!tareas.delete(req.params.id)) return falla(res, 404, 'no_existe', 'Esa tarea no existe');
    res.status(204).end();
  });

  app.use((req, res) => falla(res, 404, 'no_existe', `No existe ${req.method} ${req.path}`));
  app.use((error, req, res, next) => {
    if (error.type === 'entity.too.large') return falla(res, 413, 'muy_grande', 'El cuerpo pasa de 100 KB');
    if (error.status === 400) return falla(res, 400, 'json_incorrecto', 'El JSON está mal escrito');
    console.error(error);
    falla(res, 500, 'interno', 'Algo falló');
  });
  return app;
}
