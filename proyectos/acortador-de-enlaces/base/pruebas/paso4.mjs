import { cierto, igual } from './ayuda.mjs';
import { DIA, corto } from './corto.mjs';
const guardadas = (db) => db.prepare('SELECT coalesce(sum(cuantas), 0) AS n FROM visitas').get().n;
export default [
  ['Cuenta las visitas, por día', () => corto(async (v, { crea, reloj }) => { const e = await crea(); for (let i = 0; i < 3; i++) await v.pide(`/${e.codigo}`); reloj.t += DIA; await v.pide(`/${e.codigo}`); const r = (await v.pide(`/enlaces/${e.codigo}`)).json; igual([r.url, r.visitas, r.dias], ['https://ejemplo.com/muy/largo', 4, [{ dia: '2026-03-09', cuantas: 3 }, { dia: '2026-03-10', cuantas: 1 }]]); })],
  ['Visitar no escribe en la base: se apunta de golpe', () => corto(async (v, { crea, db }) => { const e = await crea(); await Promise.all(Array.from({ length: 50 }, () => v.pide(`/${e.codigo}`))); igual(guardadas(db), 0, 'Visitas escritas justo después (se escriben cada par de segundos)'); igual((await v.pide(`/enlaces/${e.codigo}`)).json.visitas, 50); })],
  ['Al apagar no se pierde ninguna', () => corto(async (v, { crea, db, app }) => { const e = await crea(); for (let i = 0; i < 5; i++) await v.pide(`/${e.codigo}`); cierto(typeof app.locals.cierra === 'function', 'Deja en app.locals.cierra una función que escriba lo que falte'); await app.locals.cierra(); igual(guardadas(db), 5); })],
  ['Se escriben solas, sin pedirlo', () => corto(async (v, { crea, db }) => { const e = await crea(); await v.pide(`/${e.codigo}`); for (let i = 0; i < 60 && !guardadas(db); i++) await new Promise((r) => setTimeout(r, 100)); igual(guardadas(db), 1, 'Visitas escritas tras seis segundos'); })],
  ['`HEAD` y los enlaces caducados no cuentan', () => corto(async (v, { crea, reloj }) => { const e = await crea({ dias: 1 }); igual((await v.pide(`/${e.codigo}`, { method: 'HEAD' })).estado, 302); reloj.t += 2 * DIA; await v.pide(`/${e.codigo}`); igual((await v.pide(`/enlaces/${e.codigo}`)).json.visitas, 0); })],
  ['Un enlace sin visitas da 0, y uno que no existe, 404', () => corto(async (v, { crea }) => { const e = await crea(), r = (await v.pide(`/enlaces/${e.codigo}`)).json; igual([r.visitas, r.dias], [0, []]); igual((await v.pide('/enlaces/nada99')).estado, 404); })],
];
