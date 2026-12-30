import path from 'node:path';
import express from 'express';
import { engine } from 'express-handlebars';
import { z } from 'zod';
import { TIPOS } from './datos.js';
import * as helpers from './helpers.js';
import { aCentimos } from './importe.js';

const raiz = path.join(import.meta.dirname, '..');

const Gasto = z.object({
  fecha: z.iso.date('Escribe una fecha'),
  tipo: z.enum(TIPOS, 'Elige un tipo'),
  concepto: z.string('Escribe en qué').trim().min(1, 'Escribe en qué').max(80, 'Máximo 80 letras'),
  importe: z.string('Escribe un importe').transform((t, ctx) => aCentimos(t) ?? (ctx.addIssue({ code: 'custom', message: 'Escribe un importe, como 12,50' }), z.NEVER)),
});

export function crearApp({ db, ahora = () => new Date() }) {
  const app = express();
  app.engine('handlebars', engine({ helpers }));
  app.set('view engine', 'handlebars');
  app.set('views', path.join(raiz, 'views'));
  app.use(express.static(path.join(raiz, 'public')));

  const gastos = () => db.prepare('SELECT * FROM gastos ORDER BY fecha DESC, id DESC').all();

  const enseña = (res, mas = {}) => {
    const lista = gastos();
    res.render('gastos', { titulo: 'Mis gastos', gastos: lista, total: lista.reduce((s, g) => s + g.importe, 0), tipos: TIPOS, valores: { fecha: ahora().toISOString().slice(0, 10) }, errores: {}, ...mas });
  };
  app.get('/', (req, res) => enseña(res));
  app.post('/gastos', express.urlencoded(), (req, res) => {
    const r = Gasto.safeParse(req.body ?? {});
    if (!r.success) return enseña(res.status(400), { valores: req.body ?? {}, errores: z.flattenError(r.error).fieldErrors });
    const { fecha, tipo, concepto, importe } = r.data;
    db.prepare('INSERT INTO gastos (fecha, tipo, concepto, importe) VALUES (?, ?, ?, ?)').run(fecha, tipo, concepto, importe);
    res.redirect(303, '/');
  });
  return app;
}
