import { cierto, igual, lanza } from './ayuda.mjs';
import { DIA, api, choques } from './mesa.mjs';
const cuenta = (l) => Object.fromEntries(Object.entries(Object.groupBy(l, (r) => r.estado)).map(([k, x]) => [k, x.length]));
export default [
  ['Treinta personas quieren la única mesa de seis: una la consigue', () => api(async (v, { reserva, sql }) => { const r = await Promise.all(Array.from({ length: 30 }, () => reserva('21:00', 6))); igual(cuenta(r), { 201: 1, 409: 29 }); igual(await choques(sql), 0, 'Reservas que se pisan'); })],
  ['Treinta para dos: se llenan las cuatro mesas, y ninguna se repite', () => api(async (v, { reserva, sql }) => { const r = await Promise.all(Array.from({ length: 30 }, () => reserva('21:00', 2))); igual(await choques(sql), 0, 'Reservas que se pisan'); igual(cuenta(r), { 201: 4, 409: 26 }, 'Si te quitan una mesa, prueba con otra. Respuestas'); })],
  ['A horas distintas que se cruzan, tampoco', () => api(async (v, { reserva, sql }) => { await Promise.all(Array.from({ length: 40 }, (_, i) => reserva(['20:00', '20:30', '21:00', '21:30', '22:00'][i % 5], 1 + (i % 6)))); igual(await choques(sql), 0, 'Reservas que se pisan'); cierto((await sql('SELECT 1 FROM reservas')).length >= 4); })],
  ['Lo impide la base, no solo el programa', () => api(async (v, { sql }) => { const mete = (h, e = 'activa') => sql('INSERT INTO reservas (mesa, persona, personas, inicio, fin, estado) VALUES (1, 1, 2, $1::timestamp, $1::timestamp + interval \'90 minutes\', $2)', [`${DIA} ${h}`, e]); await mete('20:00'); cierto(await lanza(() => mete('21:00')), 'Un INSERT a mano ha podido pisar otra reserva: falta una restricción, en una migración nueva'); await mete('21:30'); await mete('20:30', 'cancelada'); })],
];
