import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cierto, enCarpeta, igual, trae } from './ayuda.mjs';
import { cierra, con, habla, pedir } from './tcp.mjs';
const sitio = (usa) => enCarpeta(async (d) => { const servirArchivos = await trae('src/archivos.js', 'servirArchivos'); mkdirSync(join(d, 'p')); const pon = (n, t) => writeFileSync(join(d, 'p', n), t); pon('a.css', 'a{}'); pon('b.css', 'b{}'); return con(servirArchivos(join(d, 'p')), (puerto) => usa({ puerto, pon, pide: (ruta, mas = '') => habla(puerto, pedir(ruta, mas + cierra)) })); });
const etag = (r) => { const m = /^etag: ("[^"\r\n]+")\r$/im.exec(r.texto); cierto(m, `Falta ETag, con un valor entre comillas. Llega:\n${r.texto.split('\r\n\r\n')[0]}`); return m[1]; }, si = (v) => `If-None-Match: ${v}\r\n`, cuerpo = (r) => r.texto.slice(r.texto.indexOf('\r\n\r\n') + 4);
export default [
  ['El mismo archivo, el mismo `ETag`; otro contenido, otro', () => sitio(async ({ pide, pon }) => { const a = etag(await pide('/a.css')); igual(etag(await pide('/a.css')), a); cierto(etag(await pide('/b.css')) !== a, 'Dos archivos distintos tienen el mismo ETag'); pon('a.css', 'c{}'); cierto(etag(await pide('/a.css')) !== a, 'El archivo ha cambiado, con el mismo tamaño, y su ETag no'); })],
  ['Si ya lo tiene, un 304 sin cuerpo', () => sitio(async ({ pide }) => { const a = etag(await pide('/a.css')), r = await pide('/a.css', si(a)); igual([r.estados, cuerpo(r), etag(r)], [[304], '', a]); })],
  ['Si tiene otro, el archivo entero', () => sitio(async ({ pide, pon }) => { const a = etag(await pide('/a.css')); pon('a.css', 'nuevo{}'); const r = await pide('/a.css', si(a)); igual([r.estados, cuerpo(r)], [[200], 'nuevo{}']); })],
  ['Con varios valores, y con `W/`', () => sitio(async ({ pide }) => { const a = etag(await pide('/a.css')); igual((await pide('/a.css', si(`"otro", W/${a}`))).estados, [304]); igual((await pide('/a.css', si('"otro", W/"mas"'))).estados, [200]); })],
  ['La conexión sigue: después del 304 llega la siguiente', () => sitio(async ({ puerto, pide }) => { const a = etag(await pide('/a.css')), r = await habla(puerto, [pedir('/a.css', si(a)), pedir('/b.css', cierra)]); igual(r.estados, [304, 200]); cierto(r.texto.endsWith('b{}'), 'La segunda respuesta no llega entera'); })],
  ['Lo que no existe sigue siendo un 404', () => sitio(async ({ pide }) => igual((await pide('/nada.css', si('"x"'))).estados, [404]))],
];
