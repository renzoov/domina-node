import http from 'node:http'; import fs from 'node:fs'; import pw from 'playwright'; import { normaliza, error } from './normaliza.mjs';
const [, , nav = 'chromium', filtro = ''] = process.argv; const esperado = JSON.parse(fs.readFileSync('esperado.json'));
const s = http.createServer((q, r) => { const f = q.url === '/' ? 'pagina.html' : q.url.slice(1); if (!['pagina.html', 'obrero.js'].includes(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', f.endsWith('js') ? 'text/javascript' : 'text/html'); r.end(fs.readFileSync(f)); }).listen(0);
const b = await pw[nav].launch(); const pasada = async (movil, rapido) => {
const x = await b.newContext(movil ? pw.devices[nav === 'webkit' ? 'iPhone 15' : 'Pixel 7'] : {}); const p = await x.newPage(); p.on('pageerror', (e) => console.log('PAGINA', e.message));
await p.goto(`http://localhost:${s.address().port}/`); await p.waitForFunction('window.lista');
const lib = { 'lib/mates.mjs': fs.readFileSync('casos/lib/mates.mjs', 'utf8'), 'lib/viejo.cjs': fs.readFileSync('casos/lib/viejo.cjs', 'utf8'), 'lib/datos.json': fs.readFileSync('casos/lib/datos.json', 'utf8') };
let bien = 0, mal = 0; const ms = [], arr = [];
for (const c of Object.keys(esperado).filter((c) => c.includes(filtro))) {
  const r = await p.evaluate((t) => ejecuta(t), { archivos: { [c]: fs.readFileSync('casos/' + c, 'utf8'), ...lib }, principal: c, rapido }); const e = esperado[c]; ms.push(r.ms); arr.push(r.arranque);
  const o = normaliza(r.salida), er = error(r.error); if (o === e.salida && r.codigo === e.codigo && er === e.error) { bien++; continue; }
  mal++; console.log(`--- ${c} codigo ${r.codigo}/${e.codigo}`); const A = e.salida.split('\n'), B = o.split('\n'); let n = 0; for (let i = 0; i < Math.max(A.length, B.length) && n < 6; i++) if (A[i] !== B[i]) { n++; console.log(`  node: ${A[i]}\n  sim : ${B[i]}`); } if (er !== e.error || r.codigo === 'roto') console.log('  err node:', e.error, '\n  err sim :', r.error.slice(0, 500));
}
if (!filtro && rapido) { const v = await p.evaluate(() => ejecuta({ archivos: { 'a.mjs': 'while (true);' }, principal: 'a.mjs' }, 1500)); const sig = await p.evaluate(() => ejecuta({ archivos: { 'a.mjs': 'console.log("vivo")' }, principal: 'a.mjs' })); console.log('bucle infinito:', v.codigo, v.ms, 'ms; despues:', sig.salida.trim());
  const fuga = await p.evaluate(() => { localStorage.setItem('x', 'secreto'); return ejecuta({ archivos: { 'a.mjs': 'let r=[]; try{ r.push(typeof localStorage) }catch(e){r.push(e.name)} try{ r.push(await new Promise((s)=>{const q=new XMLHttpRequest();q.open("GET","https://example.com");q.onload=()=>s("SALIO");q.onerror=()=>s("red cerrada");q.send()})) }catch(e){r.push("red cerrada "+e.name)} console.log(r.join(" | "))' }, principal: 'a.mjs' }); }); console.log('aislado:', fuga.salida.trim() || fuga.error, fuga.codigo); }
ms.sort((a, b) => a - b); arr.sort((a, b) => a - b); console.log(`${nav}${movil ? ' movil' : ''}${rapido ? '' : ' tiempo real'} ${b.version()}: ${bien} iguales, ${mal} distintos; arranque mediana ${arr[arr.length >> 1]} ms; caso mediana ${ms[ms.length >> 1]} peor ${ms.at(-1)} ms`);
await x.close(); };
await Promise.all([pasada(false, true), ...(nav === 'firefox' ? [] : [pasada(true, true)])]); await pasada(false, false);
await b.close(); s.close();
