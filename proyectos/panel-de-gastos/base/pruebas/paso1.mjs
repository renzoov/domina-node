import { readFileSync } from 'node:fs';
import { cierto, igual } from './ayuda.mjs';
import { contiene } from './web.mjs';
import { panel } from './panel.mjs';
const vista = (f) => readFileSync(new URL(`../views/${f}.handlebars`, import.meta.url), 'utf8').replace(/{{!--[\s\S]*?--}}/g, '').trim();
const veces = (r, t) => r.texto.toLowerCase().split(t).length - 1, tituloDe = (r) => /<title>\s*([^<]*?)\s*<\/title>/i.exec(r.texto)?.[1];
const entera = (r, cual) => { for (const t of ['<!doctype html>', '<main', '</main>', '</body>', '</html>']) igual(veces(r, t), 1, `Veces que sale ${t} en ${cual}`); contiene(r, '<h1', '/estilo.css'); };
export default [
  ['La página principal está completa, con su estilo', () => panel(async (v) => { const r = await v.pide('/'); igual(r.estado, 200, 'El estado de /'); entera(r, 'la página principal'); })],
  ['Lo que no existe responde 404, con otra página completa', () => panel(async (v) => { const r = await v.pide('/nada'); igual(r.estado, 404); entera(r, 'el 404'); })],
  ['Cada página pone su propio `<title>`', () => panel(async (v) => { const [a, b] = [tituloDe(await v.pide('/')), tituloDe(await v.pide('/nada'))]; cierto(a && b && a !== b, `Los títulos son «${a}» y «${b}»`); })],
  ['El marco se escribe una vez, en `layouts/main`', () => { const m = vista('layouts/main'); cierto(/<!doctype html>/i.test(m), 'views/layouts/main.handlebars debe empezar con <!doctype html>'); cierto(/{{{\s*body\s*}}}/.test(m), 'En views/layouts/main.handlebars falta {{{body}}}'); for (const f of ['gastos', 'mensaje']) cierto(vista(f) && !/<!doctype|<body/i.test(vista(f)), `views/${f}.handlebars solo lleva lo suyo, sin <!doctype html>`); }],
];
