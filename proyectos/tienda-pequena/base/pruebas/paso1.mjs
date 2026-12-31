import { readFileSync } from 'node:fs';
import { cierto, igual } from './ayuda.mjs';
import { contiene } from './web.mjs';
import { tienda } from './tienda.mjs';
const vista = (f) => readFileSync(new URL(`../views/${f}.pug`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '').trim();
const veces = (r, t) => r.texto.toLowerCase().split(t).length - 1, tituloDe = (r) => /<title>\s*([^<]*?)\s*<\/title>/i.exec(r.texto)?.[1];
const entera = (r, cual) => { for (const t of ['<!doctype html>', '<main', '</main>', '</body>', '</html>']) igual(veces(r, t), 1, `Veces que sale ${t} en ${cual}`); contiene(r, '<h1', '/estilo.css'); };
export default [
  ['La portada es una página completa, con su estilo', () => tienda(async (v) => { const r = await v.pide('/'); igual(r.estado, 200, 'El estado de /'); entera(r, 'la portada'); })],
  ['Lo que no existe responde 404, con otra página completa', () => tienda(async (v) => { const r = await v.pide('/nada'); igual(r.estado, 404); entera(r, 'el 404'); })],
  ['El `<title>` cambia de una página a otra', () => tienda(async (v) => { const [a, b] = [tituloDe(await v.pide('/')), tituloDe(await v.pide('/nada'))]; cierto(a && b && a !== b, `Los títulos son «${a}» y «${b}»`); })],
  ['El marco se escribe una vez, y las páginas lo extienden', () => { cierto(/^doctype html/i.test(vista('base')), 'views/base.pug debe empezar con «doctype html»'); for (const f of ['catalogo', 'mensaje']) cierto(/^extends\s+(\.\/)?base/.test(vista(f)), `views/${f}.pug debe empezar con «extends base»`); }],
];
