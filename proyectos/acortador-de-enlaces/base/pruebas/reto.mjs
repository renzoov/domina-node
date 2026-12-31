import { cierto, igual } from './ayuda.mjs';
import { DIA, corto } from './corto.mjs';
import { contiene, noContiene } from './web.mjs';
export default [
  ['Con `+`, una página con la dirección completa', () => corto(async (v, { crea }) => { const e = await crea({ alias: 'verano' }), r = await v.pide(`/${e.codigo}+`); igual(r.estado, 200, 'GET /verano+'); cierto(/^text\/html/.test(r.cabeceras.get('content-type')), 'Debe ser HTML'); contiene(r, 'href="https://ejemplo.com/muy/largo"', '>https://ejemplo.com/muy/largo<'); })],
  ['La dirección va escapada', () => corto(async (v, { crea }) => { const e = await crea({ url: 'https://ejemplo.com/?a=1&copy=2#"><img src=x>' }), r = await v.pide(`/${e.codigo}+`); contiene(r, 'a=1&amp;copy=2'); noContiene(r, '<img src=x', 'a=1&copy'); })],
  ['Mirar no cuenta como visita', () => corto(async (v, { crea }) => { const e = await crea(); await v.pide(`/${e.codigo}+`); await v.pide(`/${e.codigo}+`); await v.pide(`/${e.codigo}`); igual((await v.pide(`/enlaces/${e.codigo}`)).json.visitas, 1); })],
  ['Sin el `+`, lleva como siempre', () => corto(async (v, { crea }) => { const e = await crea(); await v.pide(`/${e.codigo}+`); const r = await v.pide(`/${e.codigo}`); igual([r.estado, r.a], [302, 'https://ejemplo.com/muy/largo']); })],
  ['Ni los que no existen ni los caducados', () => corto(async (v, { crea, reloj }) => { const e = await crea({ dias: 1 }); igual((await v.pide('/nada+')).estado, 404); igual((await v.pide(`/${e.codigo}+`)).estado, 200); reloj.t += DIA; igual((await v.pide(`/${e.codigo}+`)).estado, 410); })],
];
