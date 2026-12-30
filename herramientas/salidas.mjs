// Ejecuta con Node 26 real cada programa de las lecciones y guarda lo que responde en src/datos/salidas.json.
// Solo corre lo nuevo. `npm run salidas -- 2-3` enseña además lo que responde esa lección; `--todo` lo repite todo.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn } from 'node:child_process'; import { parse } from 'yaml';
import { usados, basesDe } from '../src/util/paquetes.mjs'; import { arranca, aReal, deReal, enVia, sinVia } from './bases.mjs';
import { cabecera, programa, clave, conPrueba, limpia } from '../src/util/bloques.mjs';
const win = path.resolve('node_modules/node-win-x64/bin/node.exe'), NODE = fs.existsSync(win) ? win : process.execPath, D = 'src/content/lecciones/', F = 'src/datos/salidas.json', todo = process.argv.includes('--todo'), ver = process.argv.slice(2).filter((a) => /^\d+-|^errores$/.test(a));
const guarda = !todo && fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : {}, nuevo = {}, cola = []; let mal = 0;
for (const f of [...fs.readdirSync(D).filter((x) => x.endsWith('.md')), '../autodiagnostico.md', '../portada.md', '../../datos/errores.yaml']) {
  const apoyo = f.endsWith('.yaml'), id = apoyo ? 'errores' : f.slice(0, -3), crudo = fs.readFileSync(D + f, 'utf8').replace(/\r\n/g, '\n'), t = apoyo ? parse(crudo).map((x) => x.cuerpo).join('\n') : crudo, [, cab, cuerpo] = t.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [0, 'ejercicios: []', t];
  const pon = (p, que, x = {}) => cola.push({ id, que, p, k: clave(p), ...x });
  for (const m of cuerpo.matchAll(/^(`{3,})([^\n`]+)\n([\s\S]*?)\n\1$/gm)) { const c = cabecera(m[2]); if (['editor', 'real', 'falla'].includes(c.tipo)) pon(programa(m[2], m[3]), `${c.tipo} ${c.nombre ?? ''}`, { falla: c.tipo === 'falla' || 'error' in c.op }); if (c.tipo === 'predice') { const y = parse(m[3]); if (y.codigo && y.corre !== false) pon(programa(`editor ${y.archivo ?? 'programa.mjs'}`, y.codigo), 'predice', { falla: !!y.error }); } }
  let y; try { y = parse(cab); } catch (e) { console.log(`✗ ${id}: ${e.message}`); mal++; continue; }
  for (const e of y.ejercicios ?? []) if (e.tipo === 'funciona') pon(conPrueba(e, e.solucion), `solución de ${e.id}`, { espera: e.salida });
}
// Con «linux=si» el programa ve las rutas como en Linux: el resultado no depende de la computadora que construye la web
const LINUX = "import __p from 'node:path';import{syncBuiltinESMExports as __s}from'node:module';Object.assign(__p,__p.posix);process.cwd=()=>'/app';__s();";
// Los que abren un puerto van de uno en uno: casi todos usan el 3000. También los que miran el servidor entero, o Redis, que es uno solo.
// Los demás que usan una base se reparten en dos vías, cada una con la suya
const vias = [0, 1, 2].map(() => ({ cola: Promise.resolve(), n: 0 })), SOLO = /listen\(|serve\(|localhost|\b[34]\d{3}\b|database: 'notas'|pg_stat|pg_locks|pg_database|\b(?:5432|27017)\b|(?:CREATE|DROP) (?:ROLE|DATABASE)|dbName|useDb/i;
// Los que usan paquetes de npm corren en una carpeta que ve los de este proyecto
const CON = path.join(os.tmpdir(), 'domina-node'), conPaq = () => { fs.mkdirSync(CON, { recursive: true }); const e = path.join(CON, 'node_modules'); if (!fs.existsSync(e)) fs.symlinkSync(path.resolve('node_modules'), e, 'junction'); return CON; };
let db; const VUELTAS = 2, corre = (p) => { const bs = basesDe(p.archivos), solo = bs.includes('redis') || Object.values(p.archivos).some((t) => SOLO.test(t)); if (!bs.length && !solo) return lanza(p, 0); const v = solo ? 0 : vias[1].n <= vias[2].n ? 1 : 2, x = vias[v]; x.n++; return (x.cola = x.cola.then(() => lanza(p, v)).finally(() => { x.n--; })); }, lanza = async (p, v) => { const bs = basesDe(p.archivos); if (bs.length) await db.prepara(bs, p.archivos, v); const r = await proceso(p, bs, v); if (bs.length) for (const k of ['salida', 'error']) r[k] = sinVia(deReal(r[k])); return r; }, proceso = (p, bs, v) => new Promise((si) => {
  const d = fs.mkdtempSync(path.join(usados(p.archivos).length || Object.values(p.archivos).some((t) => /@grpc\/|pdfmake|pdfjs-dist/.test(t)) || p.archivos['package.json']?.includes('"dependencies"') ? conPaq() : os.tmpdir(), 'corre-')); for (const [n, t] of Object.entries(p.archivos)) { fs.mkdirSync(path.dirname(path.join(d, n)), { recursive: true }); fs.writeFileSync(path.join(d, n), bs.length ? enVia(aReal(t), v) : t); }
  const lin = p.banderas?.includes('@linux'); if (lin) fs.writeFileSync(path.join(d, p.principal), LINUX + p.archivos[p.principal]);
  const TS = Object.values(p.archivos).some((t) => /^\s*@Entity\(/m.test(t)); if (TS) fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}'); if (TS && !p.archivos['tsconfig.json']) fs.writeFileSync(path.join(d, 'tsconfig.json'), '{"compilerOptions":{"experimentalDecorators":true,"module":"nodenext","target":"es2024","useDefineForClassFields":false}}');
  const h = spawn(NODE, [...(TS ? ['--import', 'tsx'] : []), ...(p.banderas ?? []).filter((b) => b[0] !== '@'), p.principal, ...(p.args ?? [])], { cwd: d, env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, TEMP: os.tmpdir(), NO_COLOR: '1', ...(bs.length ? Object.fromEntries(Object.entries(db.env).map(([k, u]) => [k, enVia(u, v)])) : {}) } }), r = { salida: '', error: '' };
  h.stdin.on('error', () => {}); const teclea = (p.entrada ?? '').split('\n'); if (p.entrada) { teclea.forEach((l, i) => setTimeout(() => h.stdin.write(l + '\n'), 300 + 150 * i)); setTimeout(() => h.stdin.end(), 300 + 150 * teclea.length); } else h.stdin.end();
  h.stdout.setEncoding('utf8').on('data', (x) => { r.salida += x; }); h.stderr.setEncoding('utf8').on('data', (x) => { r.error += x; }); const reloj = setTimeout(() => { r.corte = true; h.kill(); }, 15000);
  h.on('close', (c) => { clearTimeout(reloj); fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 60 }); if (lin || p.banderas?.includes('@barras')) r.salida = r.salida.replace(/([\w*])\\{1,2}(?=[\w*])/g, '$1/'); si({ salida: limpia(r.salida), error: limpia(r.error).trim(), codigo: r.corte ? 'corte' : c }); });
});
const hacen = new Set(cola.filter((x) => { const r = guarda[x.k]; return !r || r.inestable || r.codigo === 'corte'; }).flatMap((x) => basesDe(x.p.archivos))); if (hacen.size) db = await arranca([...hacen]);
const hechos = new Map(); let n = 0;
await Promise.all([0, 1, 2, 3].map(async () => { let x; while ((x = cola.shift())) {
  let r = guarda[x.k]; if (r && (r.inestable || r.codigo === 'corte' || /EADDRINUSE/.test(r.error) && !x.falla)) r = null; /* lo dudoso se repite */ if (!r) { hechos.has(x.k) || hechos.set(x.k, (async () => { const a = await corre(x.p); n++; for (let i = 1; i < VUELTAS; i++) { const b = await corre(x.p); if (a.salida !== b.salida) a.inestable = true; } return a; })()); r = await hechos.get(x.k); }
  nuevo[x.k] = r; const q = [];
  if (r.codigo === 'corte') q.push('no termina'); if (!x.falla && r.codigo && r.error && !/Warning/.test(r.error)) q.push('da error:\n' + r.error); if (x.falla && !r.error) q.push('debía fallar y no falla'); if (r.inestable) q.push('no siempre responde lo mismo'); if (x.espera !== undefined && r.salida.trimEnd() !== x.espera.trimEnd()) q.push(`debía escribir:\n${x.espera}\n…y escribe:\n${r.salida}`);
  if (q.length) { mal++; console.log(`✗ ${x.id} · ${x.que}: ${q.join('; ')}`); } else if (ver.includes(x.id)) console.log(`── ${x.id} · ${x.que}\n${r.salida}${r.error ? '[error] ' + r.error : ''}`);
} }));
await db?.para();
fs.writeFileSync(F, JSON.stringify(Object.fromEntries(Object.entries(nuevo).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1) + '\n');
console.log(`${Object.keys(nuevo).length} programas, ${n} ejecutados ahora con ${NODE === win ? 'Node 26' : process.version}, ${mal} por revisar`); process.exitCode = mal ? 1 : 0;
