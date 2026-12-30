import { readFileSync } from 'node:fs';
import { cierto, igual } from './ayuda.mjs';
import { blog } from './blog.mjs';
import { contiene } from './web.mjs';
const vista = (f) => readFileSync(new URL(`../views/${f}.ejs`, import.meta.url), 'utf8').replace(/<%#[\s\S]*?%>/g, '');
const veces = (r, t) => r.texto.toLowerCase().split(t).length - 1, tituloDe = (r) => /<title>\s*([^<]*?)\s*<\/title>/i.exec(r.texto)?.[1];
const entera = (r, cual) => { for (const t of ['<!doctype html>', '<main', '</main>', '</body>', '</html>']) igual(veces(r, t), 1, `Veces que sale ${t} en ${cual}`); contiene(r, '<h1', '/estilo.css'); };
export default [
  ['La portada es una página completa, con su estilo', () => blog(async (v) => { const r = await v.pide('/'); igual(r.estado, 200, 'El estado de /'); entera(r, 'la portada'); })],
  ['Lo que no existe responde 404, con otra página completa', () => blog(async (v) => { const r = await v.pide('/nada'); igual(r.estado, 404); entera(r, 'el 404'); })],
  ['Cada página pone su propio `<title>`', () => blog(async (v) => { const [a, b] = [tituloDe(await v.pide('/')), tituloDe(await v.pide('/nada'))]; cierto(a && b && a !== b, `Los títulos son «${a}» y «${b}»`); })],
  ['El principio y el final se escriben una vez, y las páginas los incluyen', () => { cierto(/<!doctype html>/i.test(vista('partes/arriba')), 'views/partes/arriba.ejs debe empezar con <!doctype html>'); cierto(/<\/html>/i.test(vista('partes/abajo')), 'views/partes/abajo.ejs debe cerrar </html>'); for (const f of ['portada', '404']) for (const p of ['arriba', 'abajo']) cierto(new RegExp(`<%-\\s*include\\(\\s*['"\`](\\./)?partes/${p}`).test(vista(f)), `En views/${f}.ejs falta <%- include('partes/${p}') %>`); }],
];
