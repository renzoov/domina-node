import { igual } from './ayuda.mjs';
import { contiene, noContiene, rellena } from './web.mjs';
import { panel, plano } from './panel.mjs';
const M = '/informe?mes=2026-03', pon = async (v, tipo, importe, pagina = M) => { const p = await v.pide(pagina), accion = /<form\b[^>]*action="(\/presupuestos[^"]*)"/.exec(p.texto)?.[1].replaceAll('&amp;', '&').replaceAll('&#x3D;', '='); if (!accion) throw new Error(`En ${pagina} no hay un formulario que se envíe a /presupuestos`); return rellena(v, pagina, accion, { tipo, importe }); }, ve = async (v, u = M) => plano(await v.pide(u));
export default [
  ['Se guarda, y vuelve al mismo mes', () => panel(async (v) => { const r = await pon(v, 'comida', '100'); igual([r.estado, r.a], [303, M]); contiene(await ve(v), 'Te quedan 15,50 €'); })],
  ['Dice cuánto te pasas, y con lo justo no te pasas', () => panel(async (v) => { await pon(v, 'ocio', '10,00'); contiene(await ve(v), 'Te pasas 6,00 €'); await pon(v, 'ocio', '16'); const r = await ve(v); contiene(r, 'Te quedan 0,00 €'); noContiene(r, 'Te pasas'); })],
  ['También en un tipo sin gastos, y en otros meses', () => panel(async (v) => { await pon(v, 'salud', '30'); contiene(await ve(v), 'Te quedan 30,00 €'); await pon(v, 'comida', '100'); contiene(await ve(v, '/informe?mes=2026-02'), 'Te quedan 87,65 €'); contiene(await ve(v, '/informe?mes=2024-01'), 'Te quedan 100,00 €'); })],
  ['Uno por tipo: el nuevo sustituye al de antes', () => panel(async (v) => { await pon(v, 'comida', '100'); await pon(v, 'comida', '90'); const r = await ve(v); contiene(r, 'Te quedan 5,50 €'); noContiene(r, '15,50 €'); })],
  ['Un importe mal escrito avisa, y no cambia nada', () => panel(async (v) => { await pon(v, 'comida', '100'); const r = await pon(v, 'comida', 'mucho'); igual(r.estado, 400); contiene(plano(r), 'Escribe un importe', 'febrero de 2026'); contiene(await ve(v), 'Te quedan 15,50 €'); igual((await v.envia('/presupuestos?mes=2026-03', { tipo: 'lujos', importe: '5' })).estado, 400, 'Con un tipo que no existe'); })],
  ['Vacío, lo quita', () => panel(async (v) => { await pon(v, 'comida', '100'); await pon(v, 'ocio', '20'); igual((await pon(v, 'comida', '')).estado, 303); const r = await ve(v); contiene(r, 'Te quedan 4,00 €'); noContiene(r, 'Te quedan 15,50 €'); })],
];
