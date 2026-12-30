import { trae } from './ayuda.mjs';
import { con } from './web.mjs';
const G = [['2026-03-09', 'comida', 'Mercado', 8450], ['2026-03-01', 'casa', 'Alquiler', 62000], ['2026-03-21', 'ocio', 'Cine', 1600], ['2026-02-04', 'comida', 'Panadería', 1235], ['2025-12-31', 'ocio', 'Cena', 4000]];
export const panel = async (usa, gastos = G) => { const [crearApp, abrirDatos] = await Promise.all([trae('src/app.js', 'crearApp'), trae('src/datos.js', 'abrirDatos')]), db = abrirDatos(), mete = db.prepare('INSERT INTO gastos (fecha, tipo, concepto, importe) VALUES (?, ?, ?, ?)'); for (const g of gastos) mete.run(...g); return con(crearApp({ db, ahora: () => new Date('2026-03-15T12:00:00') }), (v) => usa(v, db)); };
export const plano = (t) => (t.texto ?? t).replace(/[\u00a0\u202f]/g, ' ').replaceAll('&nbsp;', ' ');
