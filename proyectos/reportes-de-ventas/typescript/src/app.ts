// Las rutas: una página, dos dibujos, un PDF y un Excel, todos con los mismos números.
import express, { type ErrorRequestHandler, type Express } from 'express';
import { detalle, porMes, porProducto } from './consultas.ts';
import type { Base } from './db.ts';
import { crearExcel } from './excel.ts';
import { barras, linea } from './graficos.ts';
import { crearPdf } from './pdf.ts';
import { agrupar, resumir } from './resumen.ts';

export function crearApp({ db }: { db: Base }): Express {
  const app = express();
  app.use(express.static('public'));                  // la página, ya hecha
  app.param('mes', (req, res, next, mes: string) => {
    if (/^20\d\d-(0[1-9]|1[0-2])$/.test(mes)) next();
    else res.status(400).json({ error: 'El mes va así: 2026-03' });
  });
  const datos = async (mes: string) => ({ mes, meses: await porMes(db, mes), productos: await porProducto(db, mes) });

  app.get('/reportes/:mes', async (req, res) => {
    const d = await datos(req.params.mes);
    res.json({ ...resumir(d), ...d });
  });
  app.get('/reportes/:mes/grafico.svg', async (req, res) => {
    const d = await datos(req.params.mes);
    res.type('svg').send(barras({ titulo: resumir(d).destacado, datos: agrupar(d.productos).map((p) => ({ nombre: p.producto, valor: p.centimos })) }));
  });
  app.get('/reportes/:mes/meses.svg', async (req, res) => {
    const { meses } = await datos(req.params.mes);
    res.type('svg').send(linea({ titulo: 'Los últimos meses', datos: meses.map((m) => ({ nombre: `${m.mes.slice(5)}/${m.mes.slice(2, 4)}`, valor: m.centimos })) }));
  });
  app.get('/reportes/:mes/ventas.pdf', async (req, res) => {
    const pdf = await crearPdf(await datos(req.params.mes));
    res.type('pdf').set('Content-Disposition', `inline; filename="ventas-${req.params.mes}.pdf"`).send(pdf);
  });
  app.get('/reportes/:mes/ventas.xlsx', async (req, res) => {
    const { mes } = req.params;
    res.attachment(`ventas-${mes}.xlsx`).send(await crearExcel({ ...(await datos(mes)), ventas: await detalle(db, mes) }));
  });

  const alFallar: ErrorRequestHandler = (error: unknown, req, res, next) => {
    console.error(error);
    res.status(500).json({ error: 'Algo falló' });
  };
  app.use(alFallar);
  return app;
}
