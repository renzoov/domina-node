import { cierto, igual, trae } from './ayuda.mjs';
import { contiene, noContiene } from './web.mjs';
import { panel, plano } from './panel.mjs';
export default [
  ['`euros` y `dia` hablan en español', async () => { const e = await trae('src/helpers.js', 'euros'), f = await trae('src/helpers.js', 'dia'); igual([e(1250), e(123456)].map(plano), ['12,50 €', '1234,56 €']); igual([f('2026-03-09'), f('2026-01-01')], ['9 de marzo', '1 de enero']); }],
  ['La página enseña los gastos, primero el más nuevo', () => panel(async (v) => { const r = plano(await v.pide('/')); contiene(r, '9 de marzo', 'Mercado', '84,50 €', 'comida'); cierto(r.indexOf('Cine') < r.indexOf('Mercado') && r.indexOf('Mercado') < r.indexOf('Alquiler'), 'El orden debe ser Cine (21), Mercado (9) y Alquiler (1)'); })],
  ['Usa el marco común, con su título', () => panel(async (v) => { const r = await v.pide('/'); igual(r.estado, 200); contiene(r, '<title>Mis gastos</title>', '/estilo.css'); igual(r.texto.match(/<html/g)?.length, 1); })],
  ['Hay un total', () => panel(async (v) => contiene(plano(await v.pide('/')), 'Total: 75,50 €'), [['2026-03-09', 'comida', 'Pan', 5050], ['2026-03-10', 'ocio', 'Cine', 2500]])],
  ['Sin gastos, lo dice', () => panel(async (v) => { const r = await v.pide('/'); contiene(r, 'No hay ningún gasto'); noContiene(r, '<table'); }, [])],
  ['Un concepto con HTML no se ejecuta', () => panel(async (v) => { const r = await v.pide('/'); noContiene(r, '<b>x'); contiene(r, '&lt;b&gt;'); }, [['2026-03-09', 'comida', '<b>x</b>', 1]])],
];
