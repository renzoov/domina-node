// Con `astro dev` encendido, comprueba en un navegador:
// 1. que el simulador responde igual que Node 26 en cada editor y en cada solución, y que el código inicial de un ejercicio NO pasa;
// 2. que cada página abre sin errores ni desbordes, en teléfono y computadora.
// Uso: npm run simulador -- [2 | 2-3] [--foto carpeta]
import fs from 'node:fs'; import { chromium } from 'playwright'; import { parse } from 'yaml';
import { cabecera, programa, clave, conPrueba, limpia } from '../src/util/bloques.mjs';
const arg = process.argv.slice(2), filtro = arg.find((a) => /^\d+(-\d+)?$/.test(a)), foto = arg.includes('--foto') && arg[arg.indexOf('--foto') + 1], D = 'src/content/lecciones/', URL0 = process.env.WEB ?? 'http://localhost:4321';
const real = JSON.parse(fs.readFileSync('src/datos/salidas.json', 'utf8')), ids = fs.readdirSync(D).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).filter((i) => !filtro || i === filtro || i.startsWith(filtro + '-'));
const casos = [], mal = []; const dice = (t) => { mal.push(t); console.log('✗ ' + t); };
for (const id of ids) {
  const t = fs.readFileSync(D + id + '.md', 'utf8').replace(/\r\n/g, '\n'), [, cab, cuerpo] = t.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  for (const m of cuerpo.matchAll(/^(`{3,})([^\n`]+)\n([\s\S]*?)\n\1$/gm)) { const c = cabecera(m[2]); if (c.tipo === 'editor') { const p = programa(m[2], m[3]); casos.push({ id, que: 'editor ' + c.nombre, p, espera: real[clave(p)] }); } }
  for (const e of parse(cab).ejercicios) if (e.tipo === 'funciona') { casos.push({ id, que: 'solución ' + e.id, p: conPrueba(e, e.solucion), espera: { salida: e.salida, error: '', codigo: 0 } }); casos.push({ id, que: 'inicio ' + e.id, p: conPrueba(e, e.inicio), no: e.salida, veto: e.veto && new RegExp(e.veto).test(e.inicio.replace(/\/\/.*/g, '')) }); if (e.veto && new RegExp(e.veto).test(e.solucion.replace(/\/\/.*/g, ''))) dice(`${id} · la solución de ${e.id} cae en su propio veto`); }
}
const sin = (s) => limpia(s).replace(/"date":"[^"]*"/g, '').trimEnd(), corto = (e) => limpia(e).split('\n').find((l) => /^\[?(\w*Error|Uncaught)/.test(l)) ?? '';
const b = await chromium.launch(), p = await b.newPage(); await p.goto(URL0 + '/404'); await p.evaluate(async () => { window.M = await import('/src/guiones/motor.ts'); });
const n = casos.length, una = async () => { let c; while ((c = casos.shift())) {
  const r = await p.evaluate((x) => window.M.ejecuta({ archivos: x.archivos, principal: x.principal, argv: x.args ?? [], entrada: x.entrada }), c.p);
  if ('no' in c) { if (r.salida.trimEnd() === c.no.trimEnd() && r.codigo === 0 && !c.veto) dice(`${c.id} · ${c.que}: el código inicial ya pasa`); continue; }
  if (!c.espera) { dice(`${c.id} · ${c.que}: falta la salida de Node`); continue; }
  if (sin(r.salida) !== sin(c.espera.salida) || (c.espera.codigo ? corto(r.error) !== corto(c.espera.error) : r.codigo !== 0)) dice(`${c.id} · ${c.que}\n  Node:\n${c.espera.salida}${c.espera.error ? '[error] ' + corto(c.espera.error) : ''}\n  Simulador (${r.codigo}):\n${r.salida}${r.error.slice(0, 700)}`);
} };
await Promise.all([una(), una(), una(), una()]); await p.close(); console.log(`${n} programas en el simulador`);
// Páginas
const pag = await b.newPage(); await pag.goto(URL0 + '/'); const lineas = await pag.evaluate(() => [...document.querySelectorAll('a.lin')].map((a) => a.getAttribute('href'))), rutas = []; for (const l of lineas) { await pag.goto(URL0 + l); rutas.push(...(await pag.evaluate(() => [...document.querySelectorAll('.sub a')].map((a) => [a.dataset.id, a.getAttribute('href')])))); } await pag.close(); const ver = rutas.filter(([i]) => ids.includes(i)); if (!filtro) ver.unshift(['portada', '/']);
const mira = async (nombre, viewport) => { const c = await b.newContext({ viewport, reducedMotion: foto ? 'no-preference' : 'reduce' }), q = await c.newPage(); let aqui = ''; q.on('pageerror', (e) => dice(`${aqui} ${nombre}: ${e.message}`)); q.on('console', (m) => m.type() === 'error' && dice(`${aqui} ${nombre}: ${m.text().slice(0, 300)}`));
  for (const [id, r] of ver) { aqui = id; const s = await q.goto(URL0 + r, { waitUntil: 'load' }); if (s.status() !== 200) dice(`${id}: ${s.status()} ${(await q.content()).match(/<title>(.*?)<\/title>/)?.[1] ?? ''}`); await q.waitForTimeout(150);
    const x = await q.evaluate(() => ({ ancho: document.documentElement.scrollWidth - innerWidth, fuera: [...document.querySelectorAll('main *')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 && r.width && !e.closest('pre,.cod,.hit,.tabla,textarea,svg,.sal,.tie'); }).slice(0, 3).map((e) => e.tagName + '.' + e.className), eje: document.querySelectorAll('.pasos button').length, lec: !!document.querySelector('.lec'), nodos: [...document.querySelectorAll('.est')].flatMap((s) => { const n = [...s.querySelectorAll('.nodo')].map((e) => [e.textContent, e.getBoundingClientRect()]), S = s.getBoundingClientRect(); return n.flatMap(([t, a], i) => [...(a.left < S.left - 1 || a.right > S.right + 1 || a.top < S.top || a.bottom > S.bottom ? [`«${t}» se sale`] : []), ...n.slice(i + 1).filter(([, b]) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom).map(([u]) => `«${t}» pisa «${u}»`)]); }) }));
    if (x.ancho > 0 || x.fuera.length) dice(`${id} ${nombre}: se desborda ${x.ancho} px ${x.fuera}`); if (x.lec && x.eje < 3) dice(`${id} ${nombre}: ${x.eje} ejercicios`); if (x.nodos.length) dice(`${id} ${nombre}: ${x.nodos.join('; ')}`);
    if (foto) { fs.mkdirSync(foto, { recursive: true }); await q.waitForTimeout(1200); await q.screenshot({ path: `${foto}/${id}-${nombre}.jpg`, type: 'jpeg', quality: 70, fullPage: true }); } } await c.close(); };
await Promise.all([mira('computadora', { width: 1440, height: 900 }), mira('telefono', { width: 390, height: 844 })]); await b.close();
console.log(`${ver.length} páginas; ${mal.length} problemas`); process.exitCode = mal.length ? 1 : 0;
