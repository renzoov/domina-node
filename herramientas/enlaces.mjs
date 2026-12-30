// Después de construir: enlaces internos y anclas rotos, títulos y descripciones repetidos o largos, y «lección N.M» que no existen. Uso: npm run enlaces
import fs from 'node:fs'; import path from 'node:path'; import { viejas } from './fichas.mjs';
const D = 'dist', html = fs.readdirSync(D, { recursive: true }).filter((f) => f.endsWith('.html')), url = (f) => '/' + f.replaceAll('\\', '/').replace(/(\/?index)?\.html$/, ''), pag = new Map(html.map((f) => [url(f), fs.readFileSync(path.join(D, f), 'utf8')])); let mal = 0, n = 0; const dice = (t) => { mal++; console.log('✗ ' + t); };
const ids = new Map([...pag].map(([u, t]) => [u, new Set([...t.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))])), vistos = { t: new Map(), d: new Map() };
const lecciones = new Set(fs.readdirSync('src/content/lecciones').map((f) => f.slice(0, -3)));
for (const [u, t] of pag) {
  for (const [, h] of t.matchAll(/<(?:a|link|img|script)\b[^>]*?\s(?:href|src)="(\/[^"/][^"]*|\/|#[^"]+)"/g)) { n++; const [r, a] = h.split('#'), p = r ? r.replace(/(.)\/$/, '$1') : u; if (pag.has(p)) { if (a && !ids.get(p).has(decodeURIComponent(a))) dice(`${u}: no existe el ancla ${h}`); } else if (!fs.existsSync(path.join(D, decodeURIComponent(p)))) dice(`${u}: enlace roto ${h}`); }
  if (u === '/404') continue; const ti = t.match(/<title>(.*?)<\/title>/)[1], de = t.match(/name="description" content="([^"]*)"/)?.[1] ?? ''; if (de.length > 175 || de.length < 60) dice(`${u}: la descripción tiene ${de.length} letras`);
  for (const [k, v] of [['t', ti], ['d', de]]) { if (vistos[k].has(v)) dice(`${u}: repite ${k === 't' ? 'título' : 'descripción'} con ${vistos[k].get(v)}`); vistos[k].set(v, u); }
}
for (const l of lecciones) { const t = fs.readFileSync(`src/content/lecciones/${l}.md`, 'utf8').replace(/```[\s\S]*?```/g, ''); for (const [, a, b] of t.matchAll(/(?:\(|lección |en |de |como |y )(\d{1,2})\.(\d{1,2})(?=[),;:. ])/g)) if (+a <= 39 && !lecciones.has(`${a}-${b}`)) console.log(`? ${l}: menciona ${a}.${b}`); }
for (const s of viejas()) dice(`la ficha «${s}» no tiene su PDF al día: npm run fichas`);
console.log(`${pag.size} páginas, ${n} enlaces, ${mal} problemas`); process.exitCode = mal ? 1 : 0;
