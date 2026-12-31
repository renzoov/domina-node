import { igual, trae } from './ayuda.mjs';
import { contiene, noContiene } from './web.mjs';
import { panel, plano } from './panel.mjs';
const tres = [['2026-03-01', 'casa', 'a', 100], ['2026-03-02', 'ocio', 'b', 100], ['2026-03-03', 'salud', 'c', 60], ['2026-03-04', 'salud', 'd', 40], ['2026-02-04', 'salud', 'e', 9999]];
export default [
  ['`porTipo` suma cada tipo, de más a menos', () => panel(async (v, db) => { const f = (await trae('src/informes.js', 'porTipo'))(db, '2026-03'); igual(f.map((x) => [x.tipo, x.total, x.cuantos]), [['casa', 62000, 1], ['comida', 8450, 1], ['ocio', 1600, 1]]); })],
  ['Los porcentajes son enteros y siempre suman 100', async () => { const p = await trae('src/informes.js', 'porTipo'); await panel((v, db) => { const f = p(db, '2026-03').map((x) => x.porciento); igual(f.reduce((a, b) => a + b), 100, `Con tres partes iguales sale ${f.join(' + ')}. La suma debe ser`); igual([...f].sort(), [33, 33, 34]); }, tres); await panel((v, db) => igual(p(db, '2026-03').map((x) => x.porciento), [86, 12, 2])); }],
  ['La página del informe enseña cada tipo con su barra', () => panel(async (v) => { const r = await v.pide('/informe?mes=2026-03'); igual(r.estado, 200); contiene(plano(r), 'casa', '620,00 €', '86 %', 'width: 86%', 'Total: 720,50 €'); })],
  ['Un mes vacío no rompe nada', () => panel(async (v, db) => { igual((await trae('src/informes.js', 'porTipo'))(db, '2020-01'), []); const r = await v.pide('/informe?mes=2020-01'); igual(r.estado, 200); contiene(r, 'No hay ningún gasto'); noContiene(r, 'NaN'); })],
  ['Se llega desde la lista, sin perder el mes', () => panel(async (v) => contiene((await v.pide('/?mes=2026-02')).texto.replaceAll('&#x3D;', '='), '/informe?mes=2026-02'))],
];
