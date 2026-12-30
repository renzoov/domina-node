import { cierto, igual } from './ayuda.mjs';
import { DIA, corto } from './corto.mjs';
export default [
  ['Con `dias`, el enlace caduca', () => corto(async (v, { crea, reloj }) => { const e = await crea({ dias: 7 }); igual(e.caduca, '2026-03-16T12:00:00.000Z'); reloj.t += 7 * DIA - 1; igual((await v.pide(`/${e.codigo}`)).estado, 302, 'Un instante antes'); reloj.t += 1; igual((await v.pide(`/${e.codigo}`)).estado, 410, 'Cuando se cumple'); })],
  ['Sin `dias`, no caduca nunca', () => corto(async (v, { crea, reloj }) => { const e = await crea(); igual(e.caduca, null); reloj.t += 9999 * DIA; igual((await v.pide(`/${e.codigo}`)).estado, 302); })],
  ['Los días van de 1 a 365', () => corto(async (v) => { for (const dias of [0, -1, 366, 1.5, '7', null]) igual((await v.manda('POST', '/enlaces', { url: 'https://a.com', dias })).estado, 400, JSON.stringify(dias)); })],
  ['El navegador no se guarda la redirección', () => corto(async (v, { crea }) => { const r = await v.pide(`/${(await crea()).codigo}`); cierto(/no-store/.test(r.cabeceras.get('cache-control') ?? ''), 'Falta Cache-Control: no-store'); })],
  ['Se puede borrar', () => corto(async (v, { crea }) => { const e = await crea(); igual((await v.pide(`/enlaces/${e.codigo}`, { method: 'DELETE' })).estado, 204); igual((await v.pide(`/${e.codigo}`)).estado, 404); igual((await v.pide(`/enlaces/${e.codigo}`, { method: 'DELETE' })).estado, 404); })],
];
