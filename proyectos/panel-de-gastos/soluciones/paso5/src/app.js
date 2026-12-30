import path from 'node:path';
import express from 'express';
import { engine } from 'express-handlebars';
import { z } from 'zod';
import { TIPOS } from './datos.js';
import * as helpers from './helpers.js';
import { aCentimos } from './importe.js';
import { enCsv, porTipo } from './informes.js';
import { esMes, masMeses, mesDe } from './meses.js';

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

  const delMes = (mes) => db.prepare("SELECT * FROM gastos WHERE fecha LIKE ? || '-%' ORDER BY fecha DESC, id DESC").all(mes);
  // Las páginas de un mes: /?mes=2026-03. Sin él, el de hoy
  const leeMes = (req, res, next) => {
    req.mes = req.query.mes ?? mesDe(ahora());
    if (!esMes(req.mes)) return res.status(400).send('El mes se escribe así: 2026-03');
    Object.assign(res.locals, { mes: req.mes, antes: masMeses(req.mes, -1), despues: masMeses(req.mes, 1) });
    next();
  };
  const enseña = (res, mes, mas = {}) => {
    const lista = delMes(mes);
    res.render('gastos', { titulo: 'Mis gastos', gastos: lista, total: lista.reduce((s, g) => s + g.importe, 0), tipos: TIPOS, valores: { fecha: mes === mesDe(ahora()) ? ahora().toISOString().slice(0, 10) : `${mes}-01` }, errores: {}, ...mas });
  };
  app.get('/', leeMes, (req, res) => enseña(res, req.mes));
  app.post('/gastos', express.urlencoded(), leeMes, (req, res) => {
    const r = Gasto.safeParse(req.body ?? {});
    if (!r.success) return enseña(res.status(400), req.mes, { valores: req.body ?? {}, errores: z.flattenError(r.error).fieldErrors });
    const { fecha, tipo, concepto, importe } = r.data;
    db.prepare('INSERT INTO gastos (fecha, tipo, concepto, importe) VALUES (?, ?, ?, ?)').run(fecha, tipo, concepto, importe);
    res.redirect(303, `/?mes=${fecha.slice(0, 7)}`);
  });

  app.get('/informe', leeMes, (req, res) => {
    const tipos = porTipo(db, req.mes);
    // Los seis últimos meses, también los que no tienen nada
    const sumas = new Map(db.prepare("SELECT substr(fecha, 1, 7) AS mes, SUM(importe) AS total FROM gastos GROUP BY 1").all().map((f) => [f.mes, f.total]));
    const meses = Array.from({ length: 6 }, (_, i) => masMeses(req.mes, i - 5)).map((mes) => ({ mes, total: sumas.get(mes) ?? 0 }));
    const mayor = Math.max(1, ...meses.map((m) => m.total));
    for (const m of meses) m.alto = Math.round((m.total * 100) / mayor);
    const total = meses.at(-1).total, antes = meses.at(-2).total;
    res.render('informe', { titulo: 'Informe', tipos, total, meses, cambia: total - antes, sube: total > antes });
  });

  app.get('/gastos.csv', leeMes, (req, res) => {
    res.type('text/csv; charset=utf-8').attachment(`gastos-${req.mes}.csv`).send(enCsv(delMes(req.mes).reverse()));
  });
  return app;
}
