import { trae } from './ayuda.mjs';
import { conBase } from './postgres.mjs';
import { con } from './web.mjs';
export const DIA = '2026-03-10';
/** La API con su base recién estrenada. Son las 12:00 del 9 de marzo; `reloj.t` lo cambia */
export const api = (usa) => conBase(async ({ pool, sql }) => {
  const [migrar, crearApp, { estrenar }] = [await trae('src/migrar.js', 'migrar'), await trae('src/app.js', 'crearApp'), await import('../src/personas.js')], reloj = { t: '2026-03-09T12:00:00' };
  await migrar(pool); await estrenar(pool);
  return con(crearApp({ db: pool, ahora: () => reloj.t }), (v) => usa(v, { sql, pool, reloj, reserva: (hora = '21:00', personas = 2, quien = 'ana', dia = DIA) => v.manda('POST', '/reservas', { dia, hora, personas }, de(quien)) }));
});
export const de = (quien) => ({ Authorization: `Bearer ${quien}-secreto` });
/** Dos activas en la misma mesa que se pisan */
export const choques = async (sql) => (await sql("SELECT a.id AS a, b.id AS b, a.mesa FROM reservas a JOIN reservas b ON a.mesa = b.mesa AND a.id < b.id AND a.inicio < b.fin AND b.inicio < a.fin WHERE a.estado = 'activa' AND b.estado = 'activa'")).length;
