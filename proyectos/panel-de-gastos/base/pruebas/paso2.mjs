import { cierto, igual, trae } from './ayuda.mjs';
import { contiene } from './web.mjs';
import { panel, plano } from './panel.mjs';
const bueno = { fecha: '2026-03-12', tipo: 'transporte', concepto: 'Taxi', importe: '12,50' }, apunta = (v, c) => v.envia('/gastos', { ...bueno, ...c });
const ultimo = (db) => db.prepare('SELECT * FROM gastos ORDER BY id DESC').get();
export default [
  ['`aCentimos` entiende cómo escribe la gente', async () => { const a = await trae('src/importe.js', 'aCentimos'); igual(['12,50', '12.5', '12', '1.234,50', '1.234', ' 3,2 € ', '0,07', '19,99', '1234567,89'].map((t) => a(t)), [1250, 1250, 1200, 123450, 123400, 320, 7, 1999, 123456789]); }],
  ['Y lo que no se entiende es `null`', async () => { const a = await trae('src/importe.js', 'aCentimos'); for (const t of ['', '0', '-5', 'doce', '1,2,3', '12,345', '1.23,4', '1e3', undefined]) igual(a(t), null, `aCentimos(${JSON.stringify(t)})`); }],
  ['Se apunta un gasto y se vuelve a la lista', () => panel(async (v, db) => { const r = await apunta(v); igual(r.estado, 303); igual([ultimo(db).importe, ultimo(db).concepto, ultimo(db).tipo], [1250, 'Taxi', 'transporte']); contiene(plano(await v.pide(r.a)), 'Taxi', '12,50 €'); })],
  ['Con un dato malo: 400, y lo demás sigue escrito', () => panel(async (v, db) => { const r = await apunta(v, { importe: 'mucho', concepto: 'Regalo' }); igual(r.estado, 400); contiene(r, 'value="Regalo"', 'value="mucho"'); cierto(/<option[^>]*selected[^>]*>\s*transporte/.test(r.texto), 'El tipo elegido debe seguir elegido'); igual(ultimo(db).concepto, 'Cena'); })],
  ['Un día que no existe o un tipo inventado: 400', () => panel(async (v, db) => { for (const c of [{ fecha: '2026-02-30' }, { fecha: 'ayer' }, { tipo: 'yates' }, { concepto: '  ' }]) igual((await apunta(v, c)).estado, 400, JSON.stringify(c)); igual(ultimo(db).concepto, 'Cena'); })],
  ['La fecha de hoy viene puesta', () => panel(async (v) => contiene(await v.pide('/'), 'value="2026-03-15"'))],
];
