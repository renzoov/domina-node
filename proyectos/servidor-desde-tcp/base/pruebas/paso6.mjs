import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cierto, enCarpeta, igual, trae } from './ayuda.mjs';
import { cierra, con, habla, pedir } from './tcp.mjs';
const sitio = (usa) => enCarpeta(async (d) => { const servirArchivos = await trae('src/archivos.js', 'servirArchivos'), pub = join(d, 'publico'); mkdirSync(join(pub, 'fotos'), { recursive: true }); writeFileSync(join(d, 'secreto.txt'), 'clave'); writeFileSync(join(pub, 'index.html'), '<h1>ñ</h1>'); writeFileSync(join(pub, 'e.css'), 'a{}'); writeFileSync(join(pub, 'dos palabras.txt'), 'dos'); writeFileSync(join(pub, 'fotos/p.png'), Buffer.from([0x89, 0x50, 0xff, 0x00])); return con(servirArchivos(pub), usa); });
export default [
  ['`/` es `index.html`, con su tipo', () => sitio(async (puerto) => { const r = await fetch(`http://127.0.0.1:${puerto}/?v=2`); igual([r.status, r.headers.get('content-type'), await r.text()], [200, 'text/html; charset=utf-8', '<h1>ñ</h1>']); })],
  ['Cada archivo, con su tipo y sus bytes', () => sitio(async (puerto) => { const c = await fetch(`http://127.0.0.1:${puerto}/e.css`); igual(c.headers.get('content-type'), 'text/css; charset=utf-8'); await c.text(); const p = await fetch(`http://127.0.0.1:${puerto}/fotos/p.png`); igual([p.headers.get('content-type'), [...new Uint8Array(await p.arrayBuffer())]], ['image/png', [0x89, 0x50, 0xff, 0]]); })],
  ['Los nombres con espacios', () => sitio(async (puerto) => igual(await (await fetch(`http://127.0.0.1:${puerto}/dos%20palabras.txt`)).text(), 'dos'))],
  ['Lo que no está, o es una carpeta: 404', () => sitio(async (puerto) => { for (const u of ['/nada', '/fotos']) igual((await habla(puerto, pedir(u, cierra))).estados, [404], `${u} debe dar`); })],
  ['Nadie sale de la carpeta', () => sitio(async (puerto) => { for (const u of ['/../secreto.txt', '/%2e%2e/secreto.txt', '/..%2fsecreto.txt', '/..%5csecreto.txt', '/fotos/../../secreto.txt', '/%00', '/%zz']) { const r = await habla(puerto, pedir(u, cierra)); cierto(!r.texto.includes('clave') && [400, 403, 404].includes(r.estados[0]), `${u} da ${r.estados[0]}${r.texto.includes('clave') ? ' y enseña el secreto' : ''}`); } })],
  ['Solo GET y HEAD: lo demás, 405', () => sitio(async (puerto) => { const r = await habla(puerto, `DELETE /e.css HTTP/1.1\r\nHost: x\r\n${cierra}\r\n`); igual(r.estados, [405]); cierto(/^allow: GET, HEAD\r$/im.test(r.texto), 'Falta la cabecera Allow: GET, HEAD'); })],
];
