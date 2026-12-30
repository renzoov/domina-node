// Une el simulador de Node (motor/) en public/motor.js, y cada paquete de npm de src/util/paquetes.mjs en public/paquetes/. Los cargan los editores de la web.
import { rolldown } from 'rolldown'; import { resolve } from 'node:path'; import fs from 'node:fs'; import zlib from 'node:zlib'; import { builtinModules } from 'node:module';
import { PAQUETES, archivoDe } from '../src/util/paquetes.mjs';
const kb = (f) => { const c = fs.readFileSync(f); return `${Math.round(c.length / 1024)} KB, ${Math.round(zlib.brotliCompressSync(c, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }).length / 1024)} KB comprimido`; };
const p = resolve('motor/proceso.js');
const b = await rolldown({ input: 'motor/obrero.js', platform: 'browser', resolve: { alias: { 'process/': p, process: p, 'safe-buffer': 'buffer', stream: 'readable-stream' } }, transform: { define: { 'process.env.NODE_ENV': '"production"', 'process.env.READABLE_STREAM': '"disable"', global: 'globalThis' } } });
await b.write({ file: 'public/motor.js', format: 'iife', minify: true }); await b.close();
console.log(`motor.js: ${kb('public/motor.js')}`);
// PostgreSQL (PGlite), MongoDB, Redis y TypeScript van en archivos aparte: cada página descarga solo lo que usa
fs.mkdirSync('public/bases', { recursive: true });
for (const n of ['postgres', 'datos', 'tipos']) { const r = await rolldown({ input: `motor/${n}.js`, platform: 'browser', logLevel: 'silent', transform: { define: { 'process.env.NODE_ENV': '"production"', 'import.meta.url': '"https://pglite.local/"' } } }); await r.write({ file: `public/bases/${n}.js`, format: 'iife', minify: true, codeSplitting: false }); await r.close(); console.log(`bases/${n}.js: ${kb(`public/bases/${n}.js`)}`); }
const G = 'node_modules/@electric-sql/pglite/dist/'; for (const [a, b] of [['pglite.wasm', 'postgres.wasm'], ['initdb.wasm', 'initdb.wasm'], ['pglite.data', 'postgres.data']]) fs.copyFileSync(G + a, 'public/bases/' + b);
// Una carpeta de datos ya creada: con ella PostgreSQL arranca en medio segundo en vez de en cinco
if (!fs.existsSync('public/bases/postgres.tgz')) { const { PGlite } = await import('@electric-sql/pglite'); const copia = async (o, sql) => { const db = await PGlite.create(o); for (const x of sql) await db.exec(x); const r = await db.dumpDataDir('gzip'); await db.close(); return r; };
  const una = await copia({}, ['create database notas']), dos = await copia({ loadDataDir: una, database: 'notas' }, ['drop database if exists postgres', 'checkpoint']); fs.writeFileSync('public/bases/postgres.tgz', Buffer.from(await dos.arrayBuffer())); }
// SQLite solo se descarga si un programa lo usa
for (const x of ['js', 'wasm']) fs.copyFileSync(`node_modules/sql.js/dist/sql-wasm.${x}`, `public/sqlite.${x}`);

// Paquetes: solo se vuelven a unir los que cambiaron de versión
const D = 'public/paquetes/', nodo = new Set(builtinModules), nombres = Object.keys(PAQUETES); fs.mkdirSync(D, { recursive: true });
const receta = fs.readFileSync('herramientas/motor.mjs', 'utf8').split('const une =')[2] + fs.readFileSync('package-lock.json', 'utf8').length;
// Sequelize y MikroORM guardan la transacción o el EntityManager en AsyncLocalStorage: sus await reponen el contexto, igual que hace motor/obrero.js con el programa
const CONTEXTO = /^sequelize$|^@mikro-orm\//, { parse } = await import('acorn');
const conContexto = (src) => { const cambios = []; let n = 0; const pon = (i, s) => cambios.push([i, s, cambios.length]);
  const visita = (x) => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(visita); if (typeof x.type !== 'string') return;
    if (x.type === 'AwaitExpression') { pon(x.start, '__vuelve(__ctx(),'); visita(x.argument); pon(x.end, ')'); return; }
    if (x.type === 'TryStatement') { const k = `__k${n++}`; pon(x.start, `{const ${k}=__ctx();`); for (const c of [x.handler?.body, x.finalizer]) if (c) pon(c.start + 1, `__vuelve(${k});`); [x.block, x.handler, x.finalizer].forEach(visita); pon(x.end, '}'); return; }
    for (const v of Object.values(x)) if (v && typeof v === 'object') visita(v); };
  visita(parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true }).body);
  let js = src; for (const [i, s] of cambios.sort((a, b) => b[0] - a[0] || b[2] - a[2])) js = js.slice(0, i) + s + js.slice(i); return js; };
const version = (n) => { const base = n.startsWith('@') ? n.split('/').slice(0, 2).join('/') : n.split('/')[0]; return JSON.parse(fs.readFileSync(`node_modules/${base}/package.json`, 'utf8')).version; };
const { createHash } = await import('node:crypto'), hechos = []; const cola = [...nombres];
const une = async (n) => {
  const f = D + archivoDe(n), sello = `/* ${n} ${version(n)} ${createHash('sha1').update(receta + PAQUETES[n] + (CONTEXTO.test(n) ? conContexto : '')).digest('hex').slice(0, 10)} */`; if (fs.existsSync(f) && fs.readFileSync(f, 'utf8').startsWith(sello)) return;
  const ns = await import(n), cjs = 'module.exports' in ns, claves = Object.keys(ns).filter((k) => k !== 'module.exports' && k !== '__esModule'), otros = new Set(PAQUETES[n]);
  const r = await rolldown({ input: 'entrada.mjs', platform: 'node', external: (x) => nodo.has(x.replace(/^node:/, '')) || x.startsWith('node:') || otros.has(x), resolve: { alias: { depd: resolve('node_modules/depd/lib/browser/index.js') } }, logLevel: 'silent',
    plugins: [{ name: 'entrada', resolveId: (x, desde) => (x === 'entrada.mjs' ? resolve('entrada.mjs')
      // Los errores de Drizzle son los de `drizzle-orm`, para que `instanceof` funcione como en Node
      : otros.has('drizzle-orm') && /[\\/]errors\.js$/.test(x) && /node_modules[\\/]drizzle-orm[\\/]/.test(desde ?? '') ? { id: 'drizzle-orm', external: true } : undefined), load: (x) => (x === resolve('entrada.mjs') ? `export { ${claves.join(', ')} } from ${JSON.stringify(n)};` : undefined),
      // GraphQL Yoga imita AbortController con un Proxy sobre EventTarget: en Node funciona, y en el navegador lanza «Illegal invocation». Se usa el de verdad, como hace con Deno y Bun
      transform: (c, id) => (/whatwg-node.server.*utils\.js$/.test(id) ? c.replace('globalThis.Bun || globalThis.Deno', 'true') : undefined) }] });
  const { output: [salida] } = await r.generate({ format: 'cjs', minify: true, keepNames: true, codeSplitting: false, exports: 'named' }); await r.close(); const codigo = CONTEXTO.test(n) ? conContexto(salida.code) : salida.code;
  fs.writeFileSync(f, `${sello}({cjs:${cjs},claves:${JSON.stringify(claves)},f(require,module,exports,__filename,__dirname){${codigo.replace(/(?<![\w.$])import\((?!\s*["'`]|[^()]*\)\s*\{)/g, 'self.__importa(')}\n}})`); hechos.push(`${n}: ${kb(f)}`);
};
await Promise.all([0, 1, 2].map(async () => { let n; while ((n = cola.shift())) await une(n); }));
for (const h of hechos.sort()) console.log('  ' + h); console.log(`${nombres.length} paquetes, ${hechos.length} unidos ahora`);
