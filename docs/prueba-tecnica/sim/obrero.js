import proceso from './proceso.js';
import EventEmitter from 'events';
import * as bufferM from 'buffer';
import path from 'path-browserify';
import stream from 'readable-stream';
import estado from 'readable-stream/lib/internal/streams/state.js';
import { StringDecoder } from 'string_decoder';
import util from 'node-inspect-extracted';
import { parse } from 'acorn';
import { Bucle, Salida, contexto, conCodigo } from './bucle.js';
import { creaFs } from './fs.js';
import { creaHttp } from './http.js';
const { Buffer } = bufferM, CWD = '/app';
estado.setDefaultHighWaterMark(false, 65536);

self.onmessage = async ({ data: { archivos, principal, rapido, argv = [], env = {} } }) => {
  const manda = (m) => postMessage(m);
  const nombres = new Map(); // direccion blob -> archivo
  let codigo, saliendo = false;
  const bucle = new Bucle({ rapido, alFallar: (e) => falla(e) });
  const termina = (c) => { if (bucle.muerto) return; bucle.muerto = true; manda({ tipo: 'fin', codigo: c, rastro: bucle.rastro }); };
  const alSalir = () => { if (saliendo) return; saliendo = true; try { proceso.emit('exit', proceso.exitCode ?? 0); } catch (e) { if (!(e instanceof Salida)) { proceso.exitCode = 1; proceso.stderr.write(formato([e]) + '\n'); } } };
  // Pila al estilo de V8 en todos los navegadores, con nombres de archivo del alumno y sin marcos internos.
  const vistos = new WeakSet();
  const arregla = (e, n = 0) => {
    if (e === null || typeof e !== 'object' || n > 3 || vistos.has(e)) return;
    if (e instanceof Error) {
      vistos.add(e);
      const n0 = e.message.match(/^can't access property "([^"]+)" of (null|undefined)/) ?? e.message.match(/^can't access property "([^"]+)", .* is (null|undefined)/), w = e.message.match(/^(null|undefined) is not an object \(evaluating '.*?\.?([\w$]+)'\)/);
      const nuevo = n0 ? [n0[2], n0[1]] : w ? [w[1], w[2]] : null; if (nuevo) e.message = `Cannot read properties of ${nuevo[0]} (reading '${nuevo[1]}')`;
      const cod = e.__codigo ? ` [${e.__codigo}]` : ''; const nombre = e.constructor?.name && e.name === 'Error' ? e.name : e.name;
      const marcos = [];
      for (const l of String(e.stack ?? '').split('\n')) for (const [b, a] of nombres) if (l.includes(b)) { const p = l.slice(l.indexOf(b) + b.length).match(/^:(\d+):(\d+)/); const f = l.match(/^\s*at (?:async )?([\w.$<> ]+) \(/)?.[1] ?? l.match(/^([\w.$]+)@/)?.[1]; if (p) marcos.push(f && f !== 'module code' ? `    at ${f} (file://${a}:${p[1]}:${p[2]})` : `    at file://${a}:${p[1]}:${p[2]}`); }
      Object.defineProperty(e, 'stack', { value: `${nombre}${cod}${e.message ? ': ' + e.message : ''}\n${marcos.join('\n') || '    at <anonymous>'}`, enumerable: false, configurable: true, writable: true });
      if (e.cause) arregla(e.cause, n + 1); if (e.errors) e.errors.forEach?.((x) => arregla(x, n + 1));
    } else for (const v of Object.values(e).slice(0, 50)) arregla(v, n + 1);
  };
  const formato = (a) => { a.forEach((x) => arregla(x)); return util.format(...a); };
  const falla = (e, origen = 'uncaughtException') => {
    if (bucle.muerto) return;
    if (origen === 'unhandledRejection' && proceso.listenerCount(origen)) return bucle.intenta(() => proceso.emit(origen, e, Promise.resolve()));
    if (proceso.listenerCount('uncaughtException')) return bucle.intenta(() => proceso.emit('uncaughtException', e, origen));
    proceso.stderr.write(`${e instanceof Error ? formato([e]) : `Uncaught ${util.inspect(e)}`}\n\nNode.js ${proceso.version}\n`);
    proceso.exitCode = 1; alSalir(); termina(1);
  };
  self.addEventListener('unhandledrejection', (ev) => { ev.preventDefault(); if (!(ev.reason instanceof Salida)) falla(ev.reason, 'unhandledRejection'); });
  const salida = (canal) => Object.assign(new stream.Writable({ decodeStrings: false, write(t, c, cb) { cb(); } }), { write(t) { if (!bucle.muerto) manda({ tipo: canal, texto: String(t) }); return true; }, isTTY: false, fd: canal === 'stdout' ? 1 : 2 });
  Object.assign(proceso, { nextTick: (...a) => bucle.nextTick(...a), argv: ['/usr/bin/node', `${CWD}/${principal}`, ...argv], env, version: 'v26.15.1', versions: { node: '26.15.1' }, platform: 'linux', arch: 'x64', pid: 4242, title: 'node', cwd: () => CWD, uptime: () => bucle.ahora() / 1000, stdout: salida('stdout'), stderr: salida('stderr'), hrtime: Object.assign(() => { const t = bucle.ahora(); return [Math.floor(t / 1e3), Math.floor((t % 1e3) * 1e6)]; }, { bigint: () => BigInt(Math.floor(bucle.ahora() * 1e6)) }), memoryUsage: () => ({ rss: 5e7, heapTotal: 1e7, heapUsed: 5e6, external: 1e6, arrayBuffers: 1e4 }), exit(c) { if (c !== undefined) proceso.exitCode = c; alSalir(); termina(Number(proceso.exitCode ?? 0)); throw new Salida(); } });

  // Relojes y temporizadores del bucle
  Date.now = () => bucle.fecha(); performance.now = () => bucle.ahora();
  const t = { setTimeout: (f, ms, ...a) => bucle.temporizador(f, ms, a, false), setInterval: (f, ms, ...a) => bucle.temporizador(f, ms, a, true), setImmediate: (f, ...a) => bucle.inmediato(f, a), clearTimeout: (x) => bucle.quita(x), clearInterval: (x) => bucle.quita(x), clearImmediate: (x) => { if (x?._) { x._.vivo = false; bucle.inmediatos = bucle.inmediatos.filter((i) => i !== x); } } };
  const aborto = (s) => { const e = conCodigo(Error, 'ABORT_ERR', 'The operation was aborted'); e.name = 'AbortError'; if (s?.reason !== undefined) e.cause = s.reason; return e; };
  const espera = (ms, v, o) => new Promise((si, no) => { const s = o?.signal; if (s?.aborted) return no(aborto(s)); const x = t.setTimeout(() => { s?.removeEventListener('abort', al); si(v); }, ms); const al = () => { t.clearTimeout(x); no(aborto(s)); }; s?.addEventListener('abort', al, { once: true }); if (o?.ref === false) x.unref(); });
  const promesas = { setTimeout: espera, setImmediate: (v) => new Promise((r) => t.setImmediate(r, v)), async *setInterval(ms, v) { while (true) yield await espera(ms, v); } };
  promesas.scheduler = { wait: (ms, o) => espera(ms, undefined, o), yield: () => promesas.setImmediate() };
  AbortSignal.timeout = (ms) => { const c = new AbortController(); t.setTimeout(() => c.abort(new DOMException('The operation was aborted due to timeout', 'TimeoutError')), ms).unref(); return c.signal; };

  const { fs, promises: fsp } = creaFs(bucle, archivos, CWD);
  const { http, fetch } = creaHttp(bucle);
  for (const m of ['text', 'json', 'arrayBuffer', 'blob', 'bytes']) for (const C of [Response, Request]) { const o = C.prototype[m]; if (o) C.prototype[m] = function () { return bucle.retiene(o.call(this)); }; }
  if (!EventEmitter.on) EventEmitter.on = (em, ev) => { const cola = [], quien = []; const oye = (...a) => (quien.length ? quien.shift().si({ value: a, done: false }) : cola.push(a)), mal = (e) => quien.shift()?.no(e); em.on(ev, oye); em.on('error', mal); return { next: () => (cola.length ? Promise.resolve({ value: cola.shift(), done: false }) : new Promise((si, no) => quien.push({ si, no }))), return: async () => { em.off(ev, oye); em.off('error', mal); return { done: true, value: undefined }; }, [Symbol.asyncIterator]() { return this; } }; };

  // AsyncLocalStorage: el contexto viaja con los callbacks; en los await lo repone el codigo reescrito.
  class AsyncLocalStorage { run(v, f, ...a) { const c = contexto.actual; contexto.actual = new Map(c).set(this, v); try { return f(...a); } finally { contexto.actual = c; } } getStore() { return contexto.actual?.get(this); } enterWith(v) { contexto.actual = new Map(contexto.actual).set(this, v); } exit(f, ...a) { return this.run(undefined, f, ...a); } }
  let conEspera = false; let empezo; const inicio = new Promise((r) => { empezo = r; });
  self.__inicia = () => { if (bucle.desde === null) { bucle.abre(); entonces.call(Promise.resolve(), () => bucle.cierra()); } empezo(); };
  self.__acaba = () => { if (!conEspera) bucle.intenta(() => bucle.vacia()); };
  self.__ctx = () => contexto.actual; self.__vuelve = (c, v) => { contexto.actual = c; return v; };
  const entonces = Promise.prototype.then, envuelve = (f) => { if (typeof f !== 'function') return f; const c = contexto.actual; return (v) => { contexto.actual = c; return f(v); }; };
  if (Object.values(archivos).some((x) => /async_hooks/.test(x))) Promise.prototype.then = function (a, b) { return entonces.call(this, envuelve(a), envuelve(b)); };

  const eventos = Object.assign(EventEmitter, { EventEmitter });
  const utilM = { ...util, promisify: (f) => (f === t.setTimeout ? espera : (...a) => new Promise((si, no) => f(...a, (e, v) => (e ? no(e) : si(v))))), callbackify: (f) => (...a) => { const cb = a.pop(); f(...a).then((v) => proceso.nextTick(cb, null, v), (e) => proceso.nextTick(cb, e)); }, types: {} };
  const rutas = Object.assign({}, path); rutas.posix = rutas;
  const internos = { events: eventos, buffer: bufferM, path: rutas, stream: Object.assign(stream), 'stream/promises': stream.promises, fs, 'fs/promises': fsp, http, util: utilM, timers: { ...t, promises: promesas }, 'timers/promises': promesas, process: proceso, string_decoder: { StringDecoder }, async_hooks: { AsyncLocalStorage }, url: { URL, URLSearchParams, fileURLToPath: (u) => decodeURIComponent(new URL(u).pathname), pathToFileURL: (p) => new URL(`file://${p}`) } };
  stream.getDefaultHighWaterMark = estado.getDefaultHighWaterMark; stream.setDefaultHighWaterMark = estado.setDefaultHighWaterMark;
  stream.Readable.fromWeb = (w, o) => stream.Readable.from((async function* () { const l = w.getReader(); try { for (;;) { const { value, done } = await bucle.retiene(l.read()); if (done) return; yield value instanceof Uint8Array ? Buffer.from(value) : value; } } finally { l.releaseLock(); } })(), { objectMode: false, ...o });
  stream.Readable.toWeb = (r) => { const i = r[Symbol.asyncIterator](); return new ReadableStream({ async pull(c) { const { value, done } = await i.next(); done ? c.close() : c.enqueue(typeof value === 'string' ? value : new Uint8Array(value)); }, cancel: () => i.return?.() }); };
  const limpia = globalThis.console;
  const escribe = (c) => (...a) => { proceso[c].write(formato(a) + '\n'); };
  const consola = { ...limpia, log: escribe('stdout'), info: escribe('stdout'), debug: escribe('stdout'), error: escribe('stderr'), warn: escribe('stderr') };
  Object.assign(globalThis, { ...t, process: proceso, Buffer, fetch, console: consola, global: globalThis });
  queueMicrotask = ((q) => (f) => q(() => { try { f(); } catch (e) { falla(e); } }))(queueMicrotask);

  // Modulos: cada archivo es un modulo real (blob) con sus importaciones reescritas.
  const hechos = new Map(); self.__internos = internos;
  const blob = (js) => URL.createObjectURL(new Blob([js], { type: 'text/javascript' }));
  const interno = (n) => { if (!hechos.has('node:' + n)) { const claves = Object.keys(internos[n]).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k) && k !== 'default'); hechos.set('node:' + n, blob(`const m=self.__internos[${JSON.stringify(n)}];export default m;${claves.map((k, i) => `const _${i}=m[${JSON.stringify(k)}];export{_${i} as ${k}};`).join('')}`)); } return hechos.get('node:' + n); };
  const noEncontrado = (m) => conCodigo(Error, 'ERR_MODULE_NOT_FOUND', m);
  const resuelve = (esp, desde) => { const s = esp.replace(/^node:/, ''); if (internos[s] && !/^[./]/.test(esp)) return interno(s); if (/^\.{0,2}\//.test(esp)) return modulo(path.resolve(path.dirname(desde), esp), desde); throw noEncontrado(`Cannot find package '${esp}' imported from ${desde}`); };
  function modulo(ruta, desde) {
    if (hechos.has(ruta)) return hechos.get(ruta);
    if (!fs.existsSync(ruta)) throw noEncontrado(`Cannot find module '${ruta}' imported from ${desde}`);
    const src = fs.readFileSync(ruta, 'utf8');
    if (ruta.endsWith('.cjs')) { const claves = new Set([...src.matchAll(/exports\.(\w+)\s*=/g)].map((m) => m[1])); for (const m of (src.match(/module\.exports\s*=\s*\{([^}]*)\}/)?.[1] ?? '').matchAll(/(?:^|,)\s*(\w+)/g)) claves.add(m[1]); const u = blob(`__inicia();const m=__requiere(${JSON.stringify(ruta)});export default m;${[...claves].map((k, i) => `const _${i}=m[${JSON.stringify(k)}];export{_${i} as ${k}};`).join('')}${ruta === `${CWD}/${principal}` ? ';__acaba()' : ''}`); hechos.set(ruta, u); return u; }
    if (ruta.endsWith('.json')) { const u = blob(`export default ${src}`); hechos.set(ruta, u); return u; }
    let arbol; try { arbol = parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, locations: true }); } catch (e) { const x = new SyntaxError(e.message.replace(/ \(\d+:\d+\)$/, '')); x.stack = `SyntaxError: ${x.message}`; proceso.stderr.write(`file://${ruta}:${e.loc?.line}\n${src.split('\n')[e.loc?.line - 1]}\n${' '.repeat(e.loc?.column ?? 0)}^\n\n`); throw x; }
    const als = /async_hooks/.test(Object.values(archivos).join('')), cambios = []; let n = 0;
    const pon = (i, f, s) => cambios.push([i, f, s, cambios.length]);
    const visita = (x, dentro) => {
      if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach((y) => visita(y, dentro));
      if (typeof x.type !== 'string') return;
      if (/Function/.test(x.type)) dentro = true; if (!dentro && (x.type === 'AwaitExpression' || x.await === true)) conEspera = true;
      if ((x.type === 'ImportDeclaration' || x.type === 'ExportNamedDeclaration' || x.type === 'ExportAllDeclaration') && x.source) { pon(x.source.start, x.end, JSON.stringify(resuelve(x.source.value, ruta)) + ';'); return; }
      if (x.type === 'ImportExpression') { pon(x.start, x.source.start, 'self.__importa('); pon(x.source.end, x.end, `,${JSON.stringify(ruta)})`); visita(x.source, dentro); return; }
      if (x.type === 'MetaProperty' && x.meta.name === 'import') { pon(x.start, x.end, `({url:${JSON.stringify('file://' + ruta)},filename:${JSON.stringify(ruta)},dirname:${JSON.stringify(path.dirname(ruta))},main:${ruta === `${CWD}/${principal}`}})`); return; }
      if (als && x.type === 'AwaitExpression') { pon(x.start, x.start, '__vuelve(__ctx(),'); visita(x.argument, dentro); pon(x.end, x.end, ')'); return; }
      if (als && x.type === 'TryStatement') { const k = `__k${n++}`; pon(x.start, x.start, `{const ${k}=__ctx();`); if (x.handler) pon(x.handler.body.start + 1, x.handler.body.start + 1, `__vuelve(${k});`); if (x.finalizer) pon(x.finalizer.start + 1, x.finalizer.start + 1, `__vuelve(${k});`); for (const c of [x.block, x.handler, x.finalizer]) visita(c, dentro); pon(x.end, x.end, '}'); return; }
      for (const [c, v] of Object.entries(x)) if (c !== 'loc' && v && typeof v === 'object') visita(v, dentro);
    };
    visita(arbol.body);
    let js = src.replace(/^#!/, '//'); for (const [i, f, s] of cambios.sort((a, b) => b[0] - a[0] || b[3] - a[3])) js = js.slice(0, i) + s + js.slice(f);
    const u = blob('__inicia();' + js + (ruta === `${CWD}/${principal}` ? '\n;__acaba()' : '')); hechos.set(ruta, u); nombres.set(u, ruta); return u;
  }
  const cache = {};
  self.__requiere = (ruta, desde) => {
    if (cache[ruta]) return cache[ruta].exports;
    if (!fs.existsSync(ruta)) { const e = new Error(`Cannot find module '${ruta}'`); e.code = 'MODULE_NOT_FOUND'; throw e; }
    const src = fs.readFileSync(ruta, 'utf8'); const m = (cache[ruta] = { exports: {}, id: ruta, filename: ruta, loaded: false }); if (ruta.endsWith('.json')) return (m.exports = JSON.parse(src));
    const pide = (e) => { const s = e.replace(/^node:/, ''); if (internos[s] && !/^[./]/.test(e)) return internos[s]; if (/^\.{0,2}\//.test(e)) { let r = path.resolve(path.dirname(ruta), e); for (const x of ['', '.js', '.cjs', '.json', '/index.js']) if (fs.existsSync(r + x) && fs.statSync(r + x).isFile()) { r += x; break; } return self.__requiere(r, ruta); } const er = new Error(`Cannot find module '${e}'\nRequire stack:\n- ${ruta}`); er.code = 'MODULE_NOT_FOUND'; throw er; };
    pide.cache = cache; pide.resolve = (e) => path.resolve(path.dirname(ruta), e); pide.main = cache[`${CWD}/${principal}`];
    try { new Function('exports', 'require', 'module', '__filename', '__dirname', src).call(m.exports, m.exports, pide, m, ruta, path.dirname(ruta)); } catch (e) { delete cache[ruta]; throw e; } m.loaded = true; return m.exports;
  };
  self.__importa = (e, desde) => { try { return bucle.retiene(import(resuelve(String(e), desde))); } catch (x) { return Promise.reject(x); } };

  let acabado = false;
  try {
    const p = import(modulo(`${CWD}/${principal}`));
    p.then(() => { acabado = true; }, (e) => { acabado = true; empezo(); if (!(e instanceof Salida)) falla(e); });
    await inicio; await bucle.corre();
    if (!bucle.muerto && !acabado) { proceso.stderr.write('Warning: Detected unsettled top-level await\n'); proceso.exitCode = 13; }
    while (!bucle.muerto) { bucle.intenta(() => proceso.emit('beforeExit', proceso.exitCode ?? 0)); await bucle.asienta(); if (!bucle.vivo()) break; await bucle.corre(); }
    if (!bucle.muerto) { alSalir(); termina(Number(proceso.exitCode ?? 0)); }
  } catch (e) { if (!(e instanceof Salida)) falla(e); }
};
postMessage({ tipo: 'listo' });
