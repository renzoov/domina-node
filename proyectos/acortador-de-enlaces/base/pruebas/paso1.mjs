import { cierto, igual } from './ayuda.mjs';
import { corto } from './corto.mjs';
export default [
  ['Una dirección larga da una corta', () => corto(async (v, { crea }) => { const e = await crea(); cierto(/^[\w-]{4,10}$/.test(e.codigo), `El código: ${e.codigo}`); igual([e.corto, e.url], [`https://cor.to/${e.codigo}`, 'https://ejemplo.com/muy/largo']); })],
  ['Abrir la corta te lleva a la larga', () => corto(async (v, { crea }) => { const url = 'https://ejemplo.com/a?b=1&c=%C3%B1#d', e = await crea({ url }), r = await v.pide(`/${e.codigo}`); igual([r.estado, r.a], [302, url]); })],
  ['Un código que no existe: 404, en JSON', () => corto(async (v) => { const r = await v.pide('/nada99'); igual([r.estado, typeof r.json?.error], [404, 'string']); })],
  ['Solo `http` y `https`', () => corto(async (v, { db }) => { for (const url of ['javascript:alert(1)', 'data:text/html,<h1>x', 'file:///etc/passwd', 'ftp://a.com', 'ejemplo.com', '', 7, null, ['https://a.com']]) igual((await v.manda('POST', '/enlaces', { url })).estado, 400, JSON.stringify(url)); igual(db.prepare('SELECT count(*) AS n FROM enlaces').get().n, 0); })],
  ['Ni con usuario y contraseña dentro, ni kilométricas', () => corto(async (v) => { for (const url of ['https://banco.com@malo.com/', 'https://ana:123@a.com', `https://a.com/${'x'.repeat(3000)}`]) igual((await v.manda('POST', '/enlaces', { url })).estado, 400, url.slice(0, 40)); })],
  ['Sin cuerpo o con JSON roto: 400', () => corto(async (v) => { igual((await v.manda('POST', '/enlaces')).estado, 400); igual((await v.pide('/enlaces', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' })).estado, 400); })],
];
