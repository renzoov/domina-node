import path from 'node:path';
import express from 'express';
import { engine } from 'express-handlebars';
import { z } from 'zod';
import { TIPOS } from './datos.js';
import * as helpers from './helpers.js';
import { aCentimos } from './importe.js';
import { porTipo } from './informes.js';
import { esMes, masMeses, mesDe } from './meses.js';

const raiz = path.join(import.meta.dirname, '..');

const Gasto = z.object({
  fecha: z.iso.date('Escribe una fecha'),
  tipo: z.enum(TIPOS, 'Elige un tipo'),
  concepto: z.string('Escribe en qué').trim()
    .min(1, 'Escribe en qué').max(80, 'Máximo 80 letras'),
  importe: z.string('Escribe un importe').transform((texto, ctx) => {
    const centimos = aCentimos(texto);
    if (centimos !== null) return centimos;
    ctx.addIssue({ code: 'custom', message: 'Escribe un importe, como 12,50' });
    return z.NEVER;
  }),
});

export function crearApp({ db, ahora = () => new Date() }) {
  const app = express();
  app.engine('handlebars', engine({ helpers }));
  app.set('view engine', 'handlebars');
  app.set('views', path.join(raiz, 'views'));
  app.use(express.static(path.join(raiz, 'public')));

  const delMes = (mes) => db.prepare(`
    SELECT * FROM gastos WHERE fecha LIKE ? || '-%'
    ORDER BY fecha DESC, id DESC`).all(mes);
  // Las páginas de un mes: /?mes=2026-03. Sin él, el de hoy
  const leeMes = (req, res, next) => {
    req.mes = req.query.mes || mesDe(ahora());
    if (!esMes(req.mes)) return res.status(400).send('El mes se escribe así: 2026-03');
    res.locals.mes = req.mes;
    res.locals.antes = masMeses(req.mes, -1);
    res.locals.despues = masMeses(req.mes, 1);
    next();
  };
  const enseña = (res, mes, mas = {}) => {
    const lista = delMes(mes);
    const total = lista.reduce((s, g) => s + g.importe, 0);
    const hoy = ahora().toISOString().slice(0, 10);
    const valores = { fecha: mes === mesDe(ahora()) ? hoy : `${mes}-01` };
    res.render('gastos', {
      titulo: 'Mis gastos', gastos: lista, total, tipos: TIPOS, valores, errores: {}, ...mas,
    });
  };
  app.get('/', leeMes, (req, res) => enseña(res, req.mes));
  app.post('/gastos', express.urlencoded(), leeMes, (req, res) => {
    const r = Gasto.safeParse(req.body ?? {});
    if (!r.success) {
      const errores = z.flattenError(r.error).fieldErrors;
      return enseña(res.status(400), req.mes, { valores: req.body ?? {}, errores });
    }
    const { fecha, tipo, concepto, importe } = r.data;
    db.prepare('INSERT INTO gastos (fecha, tipo, concepto, importe) VALUES (?, ?, ?, ?)')
      .run(fecha, tipo, concepto, importe);
    res.redirect(303, `/?mes=${fecha.slice(0, 7)}`);
  });

  app.get('/informe', leeMes, (req, res) => {
    const tipos = porTipo(db, req.mes);
    const total = tipos.reduce((s, t) => s + t.total, 0);
    res.render('informe', { titulo: 'Informe', tipos, total });
  });

  app.use((req, res) => res.status(404).render('mensaje', { titulo: 'No está aquí' }));
  return app;
}
