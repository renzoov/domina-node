// Hace cada proyecto paso a paso, como un alumno: antes de cada solución el paso falla; después, se supera, y los anteriores siguen bien. Lo mismo con el reto del final.
// npm run proyectos [-- slug otro…]. Guarda lo que se ha visto en src/datos/proyectos-probados.json; la web no se construye si está anticuado.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { parse } from 'yaml'; import { descargable } from '../src/util/descargables.ts';
const win = path.resolve('node_modules/node-win-x64/bin/node.exe'), NODE = process.env.CON ?? (fs.existsSync(win) ? win : process.execPath);
const SALE = 'src/datos/proyectos-probados.json', solo = process.argv.slice(2), datos = fs.existsSync(SALE) ? JSON.parse(fs.readFileSync(SALE, 'utf8')) : {};
const slugs = fs.readdirSync('proyectos').filter((s) => !s.startsWith('comun')), haz = slugs.filter((s) => !solo.length || solo.includes(s)); let mal = 0;
if (!haz.length) { console.log(`No hay ningún proyecto «${solo}»`); process.exit(1); }
const corre = (cwd, env, ...a) => new Promise((si) => { const p = spawn(NODE, ['comprobar.mjs', ...a], { cwd, env: { ...process.env, NO_COLOR: '1', ...env } }); let t = ''; for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', (x) => { t += x; }); p.on('close', (c) => { const b = cwd.replaceAll('\\', '/'); for (const r of [`file:///${b}/`, `file://${b}/`, `${b}/`, `${cwd}\\`, `${cwd}/`]) t = t.replaceAll(r, ''); si({ c, t: t.replaceAll('\r', '').trim() }); }); });
// Los que usan paquetes se prueban dentro de node_modules, para que encuentren los de este repositorio
const DENTRO = path.resolve('node_modules/.proyectos'); fs.mkdirSync(DENTRO, { recursive: true });
// Los que están en TypeScript, fuera: dentro de node_modules, Node no quita los tipos
const AFUERA = path.resolve('.proyectos'), TSC = path.resolve('node_modules/typescript7/bin/tsc');
async function en(archivos, f, donde = JSON.parse(archivos['package.json']).dependencies ? DENTRO : os.tmpdir()) { fs.mkdirSync(donde, { recursive: true }); const raiz = fs.realpathSync(fs.mkdtempSync(path.join(donde, 'domina-pr-'))); try { for (const [n, t] of Object.entries(archivos)) { fs.mkdirSync(path.dirname(path.join(raiz, n)), { recursive: true }); fs.writeFileSync(path.join(raiz, n), t); } return await f(raiz); } finally { fs.rmSync(raiz, { recursive: true, force: true, maxRetries: 5 }); } }
// Dos comprobaciones a la vez en total: más, y las que miden tiempos dejan de ser fiables
let libres = Number(process.env.DE_A ?? 2); const esperan = []; const turno = async (f) => { if (libres) libres--; else await new Promise((r) => esperan.push(r)); try { return await f(); } finally { if (esperan.length) esperan.shift()(); else libres++; } };
// Una base de datos para todos, encendida una vez. Al final de cada proyecto se prueba también que enciende la suya
const mongos = path.join(os.tmpdir(), 'domina-node/mongo-bin'); if (fs.existsSync(mongos)) process.env.MONGOMS_DOWNLOAD_DIR = mongos;
const JUNTAS = fs.mkdtempSync(path.join(DENTRO, 'bases-')), BASES = {}, apagan = [() => fs.rmSync(JUNTAS, { recursive: true, force: true })], usan = haz.map((s) => JSON.parse(fs.readFileSync(`proyectos/${s}/base/package.json`, 'utf8')).dependencies ?? {});
for (const c of ['comun', 'comun-postgres', 'comun-mongo']) fs.cpSync(`proyectos/${c}`, JUNTAS, { recursive: true });
const trae = (n) => import(pathToFileURL(path.join(JUNTAS, 'pruebas', n)).href);
if (usan.some((d) => d['embedded-postgres'])) { const c = fs.mkdtempSync(path.join(os.tmpdir(), 'domina-pg-')), s = await (await trae('postgres.mjs')).enciende({ carpeta: c, rapido: true }); BASES.DOMINA_PG = s.url; apagan.push(async () => { await s.apaga(); fs.rmSync(c, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); }); }
if (usan.some((d) => d['mongodb-memory-server-core'])) { const s = await (await trae('mongo.mjs')).enciende(); BASES.DOMINA_MONGO = s.url; apagan.push(s.apaga); }
const revisa = (cwd) => new Promise((si) => { const p = spawn(process.execPath, [TSC, '--pretty', 'false'], { cwd }); let t = ''; for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', (x) => { t += x; }); p.on('close', (c) => si({ c, t: t.replaceAll('\r', '').trim() })); });
// En TypeScript: los tipos cuadran, pasan los mismos pasos, el reto sigue sin hacer, y el error de la guía se ve
const enTs = async (slug, ts, no) => {
  const { rompe } = parse(fs.readFileSync(`src/content/proyectos/${slug}.yaml`, 'utf8')).ts ?? {}; if (!rompe) { no('está en TypeScript y su guía no lo cuenta'); return undefined; }
  const antes = ts[rompe.archivo] ?? '', roto = { ...ts, [rompe.archivo]: antes.replace(rompe.cambia, () => rompe.por) }; if (antes.split(rompe.cambia).length !== 2) no(`en ${rompe.archivo} tiene que estar una vez «${rompe.cambia}»`);
  const [pasos, reto, tipos, mal] = await Promise.all([turno(() => en(ts, (r) => corre(r, BASES), AFUERA)), turno(() => en(ts, (r) => corre(r, BASES, 'reto'), AFUERA)), turno(() => en(ts, revisa, AFUERA)), turno(() => en(roto, revisa, AFUERA))]);
  if (pasos.c) no(`en TypeScript:\n${pasos.t}`); if (!reto.c) no('en TypeScript, el reto ya está hecho'); if (/se puede cargar/.test(reto.t)) no(`en TypeScript, el reto no se puede cargar\n${reto.t}`); if (tipos.c) no(`los tipos no cuadran:\n${tipos.t}`);
  const dice = mal.t.split('\n').filter((l) => / error TS\d+: /.test(l)); if (dice.length !== 1) no(`el error de la guía da ${dice.length} avisos, y tiene que dar uno:\n${mal.t}`);
  return { cambia: rompe.cambia, por: rompe.por, dice: dice[0] };
};
const uno = async (slug) => {
  const d = descargable(slug), no = (t) => { mal++; console.log(`✗ ${slug}: ${t.slice(0, 1800)}`); }, prueba = (hay, ...a) => turno(() => en(hay, (r) => corre(r, a.length ? BASES : {}, ...a)));
  const suyos = JSON.parse(d.base['package.json']), tiene = { ...suyos.dependencies, ...suyos.devDependencies };
  let hay = d.base; const estados = d.pasos.map((cambia) => { const antes = hay; hay = { ...hay, ...cambia }; return { antes, luego: hay, cambia }; });
  const conReto = { ...hay, ...d.reto };
  for (const x of new Set([d.base, ...estados.map((e) => e.luego), conReto].flatMap((a) => Object.entries(a).filter(([f]) => /\.m?[jt]s$/.test(f)).flatMap(([, t]) => [...t.matchAll(/(?:^import\s(?:[^'";]*?\sfrom\s+)?|import\()'([^'.#][^']*)'/gm)].map((m) => m[1]))))) { const p = x.split('/').slice(0, x[0] === '@' ? 2 : 1).join('/'); if (!x.startsWith('node:') && !tiene[p] && p !== suyos.name) no(`usa «${p}» y no está en su package.json`); }
  // «Ahora tú solo»: con los pasos hechos falla, con nuestra solución pasa, y los pasos siguen bien
  const reto = Promise.all([prueba(hay, 'reto'), prueba(conReto, 'reto'), turno(() => en(conReto, (r) => corre(r, BASES)))]);
  const conTipos = d.ts && enTs(slug, d.ts, no);
  const final = prueba(hay), pasos = await Promise.all(estados.map(async (e, i) => {
    const [antes, r] = await Promise.all([prueba(e.antes, String(i + 1)), prueba(e.luego, String(i + 1))]);
    if (!antes.c) no(`el paso ${i + 1} está resuelto de entrada`); if (/domina-pr-/.test(antes.t)) no(`paso ${i + 1}: queda una ruta de este equipo\n${antes.t}`);
    if (!Object.keys(e.cambia).length) no(`el paso ${i + 1} no tiene solución`); if (r.c) no(`paso ${i + 1}, con la solución:\n${r.t}`);
    return { antes: antes.t, comprueba: [...r.t.matchAll(/^  [✓✗] (.+)$/gm)].map((m) => m[1]) };
  }));
  const r = await final; if (r.c) no(`al final no pasan todos:\n${r.t}`); 
  const [antes, luego, todo] = await reto, sale = (t) => [...t.matchAll(/^  [✓✗] (.+)$/gm)].map((m) => m[1]); if (!antes.c) no('el reto está resuelto de entrada'); if (/se puede cargar/.test(antes.t)) no(`el reto no se puede cargar sin resolver\n${antes.t}`); if (!Object.keys(d.reto).length) no('el reto no tiene solución'); if (luego.c) no(`reto, con la solución:\n${luego.t}`); if (todo.c) no(`con el reto hecho, un paso deja de pasar:\n${todo.t}`);
  datos[slug] = { huella: d.huella, pasos, reto: { comprueba: sale(luego.t) }, ...(d.ts && { ts: await conTipos }) }; console.log(`${slug}: ${d.pasos.length} pasos${d.ts ? ', y en TypeScript' : ''}`);
};
try { await Promise.all(haz.map(uno)); } finally { for (const f of apagan) await f(); }
if (!mal) fs.writeFileSync(SALE, JSON.stringify(Object.fromEntries(slugs.filter((s) => datos[s]).map((s) => [s, datos[s]])), null, 1) + '\n'); console.log(`${haz.length} proyectos, ${mal} problemas`); process.exitCode = mal ? 1 : 0;
