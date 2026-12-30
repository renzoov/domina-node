// Ejecuta cada trozo de la chuleta de Express y de «¿Cuál uso?» con Node y sus paquetes reales. Uso: npm run chuleta
import fs from 'node:fs'; import path from 'node:path'; import { execFile } from 'node:child_process'; import { parse } from 'yaml';
const NODO = process.platform === 'win32' ? path.resolve('node_modules/node-win-x64/bin/node.exe') : process.execPath, D = path.resolve('node_modules/_chuleta'); fs.mkdirSync(`${D}/publico`, { recursive: true }); fs.mkdirSync(`${D}/vistas`, { recursive: true });
fs.writeFileSync(`${D}/publico/guia.txt`, 'Soy la guía'); fs.writeFileSync(`${D}/vistas/hola.ejs`, '<h1>Hola, <%= nombre %></h1>');
const PIDE = `
const __pruebas = __P, __u = 'http://127.0.0.1:' + await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s.address().port)); }); let __mal = 0;
for (const [p, espera] of __pruebas) {
  let [, m, ruta, cuerpo] = p.match(/^(\\w+) (\\S+)(?: ([\\s\\S]+))?$/); const op = { method: m, headers: {}, redirect: 'manual' };
  if (m === 'JSON') { op.method = 'GET'; op.headers.Accept = 'application/json'; } if (m === 'ORIGEN') { op.method = 'GET'; op.headers.Origin = 'https://miweb.com'; } if (m === 'FLUJO') op.method = 'GET';
  if (m === 'ARCHIVO') { op.method = 'POST'; op.body = new FormData(); op.body.append(cuerpo, new Blob(['abc']), 'a.txt'); } else if (cuerpo) { op.body = cuerpo; op.headers['Content-Type'] = cuerpo[0] === '{' ? 'application/json' : 'application/x-www-form-urlencoded'; }
  const r = await fetch(__u + ruta, op), t = m === 'FLUJO' ? new TextDecoder().decode((await r.body.getReader().read()).value) : await r.text(), todo = r.status + ' ' + t + ' ' + [...r.headers].map((h) => h.join(': ')).join('\\n');
  if (!todo.includes(espera)) { __mal++; process.stderr.write('\\n@@ ' + p + '\\n  espera: ' + espera + '\\n  llegó:  ' + todo.slice(0, 700)); }
}
process.exit(__mal ? 1 : 0);`;
const cola = [], corre = (f, args = []) => new Promise((r) => execFile(NODO, [...args, f], { cwd: D, timeout: 20000 }, (e, _s, err) => r(e ? err || String(e) : '')));
for (const g of parse(fs.readFileSync('src/datos/chuleta-express.yaml', 'utf8'))) for (const n of g.notas) {
  const c = n.envuelve ? `app.get('/', (req, res) => {\n${n.c}\nres.end(); });` : n.c, todo = `${n.antes ?? ''}${c}${n.despues ?? ''}`;
  if (!n.prueba) throw new Error(`${n.t}: falta «prueba»`);
  cola.push({ t: `chuleta · ${n.t}`, puerto: /listen\(3000/.test(c), x: `${/import express/.test(todo) ? '' : "import express from 'express';\n"}${/const app = (express|crearApp)\(/.test(todo.replace(/^ +const app.*$/gm, '')) ? '' : 'const app = express();\n'}${n.antes ?? ''}\n${c}\n${n.despues ?? ''}\n${PIDE.replace('__P', () => JSON.stringify(n.prueba))}` });
}
// De «¿Cuál uso?», solo la sintaxis: el código completo está en su lección
if (fs.existsSync('src/datos/cual-uso.yaml')) for (const d of parse(fs.readFileSync('src/datos/cual-uso.yaml', 'utf8'))) for (const s of d.salidas) if (!s.archivo) cola.push({ t: `¿Cuál uso? · ${d.id} · ${s.v}`, x: s.codigo, revisa: true });
const total = cola.length; let mal = 0, turno = Promise.resolve();
await Promise.all([0, 1, 2].map(async (k) => { let c, i = 0; while ((c = cola.shift())) { const f = `${D}/p${k}-${i++}.mjs`; fs.writeFileSync(f, c.x); const e = await (c.puerto ? (turno = turno.then(() => corre(f))) : corre(f, c.revisa ? ['--check'] : [])); if (e) { mal++; console.log(`✗ ${c.t}\n${e.slice(0, 1200)}`); } } }));
fs.rmSync(D, { recursive: true }); console.log(`${total} trozos, ${mal} por revisar`); process.exitCode = mal ? 1 : 0;
