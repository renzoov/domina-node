import { cierto, igual, lanza } from './ayuda.mjs';
import { conMongo } from './mongo.mjs';
/** Una base con Ana, Luis y Eva, y tus funciones. `p` son sus id */
export const cocina = (usa) => conMongo(async ({ url }) => {
  const r = await import('../src/recetas.js').catch((e) => { throw new Error(`src/recetas.js: ${e.message}`); }), { abrir } = await import('../src/modelos.js'), m = await abrir(url);
  const t = new Proxy(r, { get: (o, n) => { cierto(typeof o[n] === 'function', `Falta escribir y exportar ${String(n)}() en src/recetas.js`); return (...a) => o[n](m, ...a); } });
  try { const p = Object.fromEntries((await m.Persona.create([{ nombre: 'Ana' }, { nombre: 'Luis' }, { nombre: 'Eva' }], { ordered: true })).map((x) => [x.nombre.toLowerCase(), String(x._id)])); return await usa(t, { m, p, gente: async (n) => (await m.Persona.insertMany(Array.from({ length: n }, (_, i) => ({ nombre: `P${i}` })))).map((x) => String(x._id)) }); } finally { await m.conexion.close(); }
});
export const arroz = (autor, mas = {}) => ({ titulo: 'Arroz con tomate', autor, raciones: 2, ingredientes: [{ nombre: 'Arroz ', cantidad: 200, unidad: 'g' }, { nombre: 'tomate', cantidad: 3 }], pasos: ['Sofríe.', 'Cuece.'], ...mas });
export const falla = async (f, nombre) => { const e = await lanza(f); igual(e && (e.name === 'Error' ? e.constructor.name : e.name), nombre, `La clase del error («${e?.message}»)`); return e; };
export const NADIE = '64b000000000000000000000';
/** Las operaciones que envía `f` a MongoDB */
export async function envia(m, f) { const l = []; m.conexion.set('debug', (coleccion, metodo) => { if (/^(find|aggregate|count)/.test(metodo)) l.push(`${coleccion}.${metodo}`); }); try { return { sale: await f(), hechas: l }; } finally { m.conexion.set('debug', false); } }
