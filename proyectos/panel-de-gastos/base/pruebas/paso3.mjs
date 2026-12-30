import { igual, trae } from './ayuda.mjs';
import { contiene, noContiene } from './web.mjs';
import { panel, plano } from './panel.mjs';
export default [
  ['`masMeses` cruza los años', async () => { const m = await trae('src/meses.js', 'masMeses'); igual([m('2026-03', -1), m('2026-01', -1), m('2025-12', 1), m('2026-03', -15)], ['2026-02', '2025-12', '2026-01', '2024-12']); }],
  ['Sin decir nada, sale el mes de hoy', () => panel(async (v) => { const r = plano(await v.pide('/')); contiene(r, 'marzo de 2026', 'Mercado', 'Total: 720,50 €'); noContiene(r, 'Panadería', 'Cena'); })],
  ['`/?mes=2025-12` enseña solo ese', () => panel(async (v) => { const r = await v.pide('/?mes=2025-12'); contiene(r, 'diciembre de 2025', 'Cena'); noContiene(r, 'Mercado'); })],
  ['Con enlaces al de antes y al de después', () => panel(async (v) => { contiene(plano(await v.pide('/?mes=2026-01')).replaceAll('&#x3D;', '='), 'mes=2025-12', 'mes=2026-02', 'diciembre de 2025', 'febrero de 2026'); })],
  ['Un mes que no existe: 400', () => panel(async (v) => { for (const m of ['2026-13', '2026-3', 'marzo', '%25', '2026-03&mes=2026-04']) igual((await v.pide(`/?mes=${m}`)).estado, 400, m); })],
  ['Al apuntar algo de otro mes, te lleva a ese mes', () => panel(async (v) => { const r = await v.envia('/gastos', { fecha: '2026-01-20', tipo: 'ocio', concepto: 'Teatro', importe: '20' }); igual(r.estado, 303); contiene(await v.pide(r.a), 'enero de 2026', 'Teatro'); })],
];
