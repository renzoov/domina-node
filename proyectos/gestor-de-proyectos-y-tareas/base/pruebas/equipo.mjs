import { cierto, igual, lanza } from './ayuda.mjs';
import { conBase } from './postgres.mjs';
const abrir = async (url) => (await import('../src/orm.js')).abrir(url);
async function prepara(url) { const orm = await abrir(url); try { await orm.em.fork().execute("insert into personas (nombre) values ('Ana'), ('Luis'), ('Eva')"); } finally { await orm.close(); } }
const codigo = async () => { const m = await import('../src/tablero.js').catch((e) => { throw new Error(`src/tablero.js: ${e.message}`); }); return new Proxy(m, { get: (o, n) => { if (n === 'then') return undefined; cierto(typeof o[n] === 'function', `Falta escribir y exportar ${String(n)}() en src/tablero.js`); return o[n]; } }); };
/** Ana (1), Luis (2) y Eva (3), y tus funciones. `en(f)` hace f(em) en una transacción y devuelve lo que diga */
export const oficina = (usa) => conBase(async ({ url, sql }) => { const t = await codigo(); const orm = await abrir(url); try { return await usa(t, { orm, sql, en: (f) => orm.em.fork().transactional(f) }); } finally { await orm.close(); } }, prepara);
/** Además: el equipo 1 (Ana y Luis), y el proyecto 1 con las columnas 1, 2 y 3 */
export const conProyecto = (usa) => oficina(async (t, o) => { await o.en(async (em) => { t.crearProyecto(em, { nombre: 'Web', equipo: t.crearEquipo(em, { nombre: 'Uno', miembros: [1, 2] }) }); }); return usa(t, { ...o, crea: async (columna, ...titulos) => { const ids = []; for (const titulo of titulos) ids.push(await o.en(async (em) => { const x = await t.crearTarea(em, { columna, titulo }); await em.flush(); return x.id; })); return ids; }, ve: async (p = 1) => (await t.tablero(o.orm.em.fork(), p)).columnas.map((c) => c.tareas.map((x) => x.titulo).join(' ')) }); });
export const falla = async (f, nombre) => { const e = await lanza(f); igual(e?.constructor.name, nombre, `La clase del error («${e?.message}»)`); return e; };
