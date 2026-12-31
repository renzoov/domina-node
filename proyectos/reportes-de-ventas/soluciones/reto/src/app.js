// Las rutas. Ya están todas. Cargan cada archivo al usarlo: lo que aún no has escrito responde 501.
import express from 'express';

const trae = async (archivo, nombre) => {
  const m = await import(`./${archivo}.js`).catch((e) => { if (e.code === 'ERR_MODULE_NOT_FOUND') return {}; throw e; });
  if (!m[nombre]) throw Object.assign(new Error(`Falta escribir ${nombre}() en src/${archivo}.js`), { estado: 501 });
  return m[nombre];
};

export function crearApp({ db }) {
  const app = express();
  app.use(express.static('public'));                  // la página, ya hecha
  app.param('mes', (req, res, next, mes) => (/^20\d\d-(0[1-9]|1[0-2])$/.test(mes) ? next() : res.status(400).json({ error: 'El mes va así: 2026-03' })));
  const datos = async (mes) => ({ mes, meses: await (await trae('consultas', 'porMes'))(db, mes), productos: await (await trae('consultas', 'porProducto'))(db, mes) });
  const anualDe = async (d) => (await trae('resumen', 'fraseAnual'))((await trae('resumen', 'resumir'))(d).total, await (await trae('consultas', 'haceUnAnio'))(db, d.mes));

  app.get('/reportes/:mes', async (req, res) => {
    const d = await datos(req.params.mes);
    res.json({ ...(await trae('resumen', 'resumir'))(d), ...d, anual: await anualDe(d) });
  });
  app.get('/reportes/:mes/grafico.svg', async (req, res) => {
    const d = await datos(req.params.mes), r = (await trae('resumen', 'resumir'))(d), productos = (await trae('resumen', 'agrupar'))(d.productos);
    res.type('svg').send((await trae('graficos', 'barras'))({ titulo: r.destacado, datos: productos.map((p) => ({ nombre: p.producto, valor: p.centimos })) }));
  });
  app.get('/reportes/:mes/meses.svg', async (req, res) => {
    const linea = await trae('graficos', 'linea'), { meses } = await datos(req.params.mes);
    res.type('svg').send(linea({ titulo: 'Los últimos meses', datos: meses.map((m) => ({ nombre: `${m.mes.slice(5)}/${m.mes.slice(2, 4)}`, valor: m.centimos })) }));
  });
  app.get('/reportes/:mes/ventas.pdf', async (req, res) => {
    const d = await datos(req.params.mes), pdf = await (await trae('pdf', 'crearPdf'))({ ...d, anual: await anualDe(d) });
    res.type('pdf').set('Content-Disposition', `inline; filename="ventas-${req.params.mes}.pdf"`).send(pdf);
  });
  app.get('/reportes/:mes/ventas.xlsx', async (req, res) => {
    const { mes } = req.params, crear = await trae('excel', 'crearExcel'), ventas = await (await trae('consultas', 'detalle'))(db, mes);
    res.attachment(`ventas-${mes}.xlsx`).send(await crear({ ...(await datos(mes)), ventas }));
  });

  app.use((error, req, res, next) => {
    if (!error.estado) console.error(error);
    res.status(error.estado ?? 500).json({ error: error.estado ? error.message : 'Algo falló' });
  });
  return app;
}
