// node:child_process, node:worker_threads y node:os. Cada hijo es otro Worker con el simulador completo: corren en paralelo de verdad.
import EventEmitter from 'events';
import path from 'path-browserify';
import { Readable, Writable } from 'readable-stream';
import { Buffer } from 'buffer';
import { conCodigo, tipo } from './bucle.js';
const real = globalThis.setTimeout.bind(globalThis);
export function creaHijos(bucle, proceso, disco, CWD, manda, yo) {
  let pid = 4300, hilo = yo.hilo?.id ?? 0;
  // Arranca otro simulador. `oye` recibe lo que diga; devuelve cómo hablarle.
  const lanza = (trabajo, oye, pasa) => {
    bucle.rapido = false; // con programas en paralelo, el reloj corre de verdad en todos
    let suelta, fin = false; const w = new Worker(self.location.href), cola = []; let listo = false;
    const vivo = new Promise((r) => { suelta = r; }); let retenido = false; const retiene = () => { if (!retenido) { retenido = true; bucle.retiene(vivo, true); } }; retiene();
    const acaba = (c, s) => { if (fin) return; fin = true; w.terminate(); bucle.es(() => { oye({ tipo: 'fin', codigo: c, senal: s }); bucle.es(() => suelta()); }); };
    w.onmessage = ({ data: d }) => { if (fin) return; if (d.tipo === 'listo') { listo = true; w.postMessage({ rapido: false, sqlite: yo.sqlite, paquetes: yo.paquetes, ...trabajo, archivos: trabajo.archivos ?? disco.copia() }, pasa ?? []); cola.forEach((x) => w.postMessage(...x)); bucle.es(() => oye({ tipo: 'arranca' })); } else if (d.tipo === 'fin') { if (d.disco) disco.trae(d.disco); acaba(d.codigo, d.senal); } else bucle.es(() => oye(d)); };
    w.onerror = (e) => { e.preventDefault?.(); bucle.es(() => oye({ tipo: 'stderr', texto: e.message + '\n' })); acaba(1); };
    return { dile: (m, t = []) => (listo ? w.postMessage(m, t) : cola.push([m, t])), acaba, get fin() { return fin; } };
  };
  // ── Worker threads
  // La copia se hace al enviar, como en Node: lo entregado queda vacío en ese momento
  const deja = (v, t = []) => { try { return structuredClone({ v, t }, { transfer: t }); } catch (e) { throw new DOMException(String(e.message).replace(/^Failed to execute '\w+' on '\w+': /, ''), 'DataCloneError'); } };
  class Hilo extends EventEmitter {
    constructor(archivo, o = {}) {
      super(); let archivos, principal; if (o.eval) { principal = '[worker eval].cjs'; archivos = { ...disco.copia(), [principal]: archivo }; } else { if (!(archivo instanceof URL) && !/^(\.{0,2}\/)/.test(archivo)) throw conCodigo(TypeError, 'ERR_WORKER_PATH', `The worker script or module filename must be an absolute path or a relative path starting with './' or '../'. Received "${archivo}"`); principal = path.relative(CWD, archivo instanceof URL ? decodeURIComponent(archivo.pathname) : path.resolve(CWD, archivo)); }
      const w = deja(o.workerData, o.transferList); this.threadId = ++hilo;
      this.h = lanza({ archivos, principal, argv: o.argv, env: o.env ?? { ...proceso.env }, hilo: { id: this.threadId, datos: w.v } }, (d) => {
        if (d.tipo === 'arranca') this.emit('online'); else if (d.tipo === 'stdout' || d.tipo === 'stderr') proceso[d.tipo].write(d.texto); else if (d.tipo === 'mensaje') this.emit('message', d.datos);
        else if (d.tipo === 'roto') this.emit('error', d.error); else if (d.tipo === 'fin') { this.threadId = -1; this.emit('exit', d.codigo); this.alFin?.(d.codigo); }
      }, w.t);
    }
    postMessage(v, t) { t = Array.isArray(t) ? t : t?.transfer ?? []; const c = deja(v, t); this.h.dile({ tipo: 'mensaje', datos: c.v }, c.t); }
    terminate() { return this.h.fin ? Promise.resolve() : new Promise((r) => { this.alFin = r; this.h.acaba(1); }); }
    ref() { return this; } unref() { return this; } [Symbol.asyncDispose]() { return this.terminate(); }
  }
  // Un puerto mantiene vivo el programa mientras alguien lo escuche
  const puerto = new EventEmitter(); let sueltaP; const agarra = () => { if (!sueltaP) bucle.retiene(new Promise((r) => { sueltaP = r; }), true); }, libera = () => { sueltaP?.(); sueltaP = null; };
  puerto.postMessage = (v, t) => { t = Array.isArray(t) ? t : t?.transfer ?? []; const c = deja(v, t); manda({ tipo: 'mensaje', datos: c.v }, c.t); };
  puerto.on('newListener', (e) => e === 'message' && agarra()); puerto.on('removeListener', (e) => { if (e === 'message' && !puerto.listenerCount('message')) libera(); });
  puerto.close = () => { libera(); bucle.es(() => puerto.emit('close')); }; puerto.unref = () => { libera(); return puerto; }; puerto.ref = () => { agarra(); return puerto; };
  if (typeof BroadcastChannel !== 'undefined') Object.assign(BroadcastChannel.prototype, { ref() { return this; }, unref() { return this; } });
  if (typeof MessagePort !== 'undefined') { const P = MessagePort.prototype, S = Symbol('suelta'), cierra = P.close; Object.assign(P, { on(e, f) { if (e !== 'message') return this; this.addEventListener('message', (m) => bucle.es(() => f(m.data))); this.start(); if (!this[S]) bucle.retiene(new Promise((r) => { this[S] = r; }), true); return this; }, once(e, f) { this.addEventListener('message', (m) => bucle.es(() => { f(m.data); this[S]?.(); }), { once: true }); this.start(); if (!this[S]) bucle.retiene(new Promise((r) => { this[S] = r; }), true); return this; }, unref() { this[S]?.(); return this; }, ref() { return this; }, close() { this[S]?.(); cierra.call(this); } }); }
  const worker_threads = { Worker: Hilo, isMainThread: !yo.hilo, threadId: yo.hilo?.id ?? 0, parentPort: yo.hilo ? puerto : null, workerData: yo.hilo?.datos ?? null, MessageChannel, MessagePort, BroadcastChannel };
  // ── Procesos hijos
  const NUM = { SIGHUP: 1, SIGINT: 2, SIGKILL: 9, SIGTERM: 15 };
  class Hijo extends EventEmitter {
    constructor(orden, args, o) {
      super(); this.spawnfile = orden; this.spawnargs = [orden, ...args]; this.exitCode = null; this.signalCode = null; this.killed = false; this.connected = !!o.ipc;
      const modo = (i) => (typeof o.stdio === 'string' ? o.stdio : o.stdio?.[i]) ?? 'pipe', lee = () => new Readable({ read() {} });
      this.stdout = modo(1) === 'pipe' ? lee() : null; this.stderr = modo(2) === 'pipe' ? lee() : null;
      this.stdin = modo(0) === 'pipe' ? new Writable({ write: (t, _, s) => { this.h?.dile({ tipo: 'entrada', texto: new Uint8Array(t) }); bucle.es(() => s()); }, final: (s) => { this.h?.dile({ tipo: 'entrada', texto: null }); s(); } }) : null;
      const sale = (c, s) => { this.exitCode = c; this.signalCode = s; this.connected = false; this.emit('exit', c, s); this.stdout?.push(null); this.stderr?.push(null); let n = 0; const cierra = () => { if (!--n) bucle.es(() => this.emit('close', c, s)); }; for (const f of [this.stdout, this.stderr]) if (f) { n++; f.once('close', cierra); if (!f.readableFlowing && !f.listenerCount('readable')) bucle.es(() => bucle.es(() => { if (f.readableFlowing === null && !f.listenerCount('readable')) f.resume(); })); } if (!n) { n = 1; cierra(); } };
      const node = orden === proceso.execPath || orden === 'node'; let i = 0; while (node && /^-/.test(args[i] ?? '') && !/^(-e|-p|--eval)$/.test(args[i])) i++;
      if (!node) { this.pid = undefined; bucle.es(() => this.emit('error', Object.assign(new Error(`spawn ${orden} ENOENT`), { errno: -2, code: 'ENOENT', syscall: `spawn ${orden}`, path: orden, spawnargs: args }))); return; }
      this.pid = ++pid; let archivos, principal, resto = args.slice(i + 1); const cwd = o.cwd ? path.resolve(CWD, String(o.cwd)) : CWD;
      if (/^-/.test(args[i] ?? '')) { principal = '[eval].cjs'; archivos = { ...disco.copia(), [principal]: args[i] === '-p' ? `console.log(${args[i + 1]})` : args[i + 1] }; resto = args.slice(i + 2); } else principal = path.relative(CWD, path.resolve(cwd, args[i]));
      this.h = lanza({ archivos, principal, argv: resto.map(String), env: { ...(o.env ?? proceso.env) }, hijo: { pid: this.pid, ipc: !!o.ipc, entrada: !!this.stdin } }, (d) => {
        if (d.tipo === 'arranca') this.emit('spawn'); else if (d.tipo === 'stdout' || d.tipo === 'stderr') { if (this[d.tipo]) this[d.tipo].push(Buffer.from(d.texto)); else if (modo(d.tipo === 'stdout' ? 1 : 2) === 'inherit') proceso[d.tipo].write(d.texto); }
        else if (d.tipo === 'mensaje') this.emit('message', d.datos); else if (d.tipo === 'suelta') { this.connected = false; this.emit('disconnect'); } else if (d.tipo === 'fin') { reloj && clearTimeout(reloj); sale(d.senal ? null : d.codigo, d.senal ?? null); }
      }); const reloj = o.timeout ? bucle.temporizador(() => this.kill(o.killSignal), o.timeout, [], false) : null; if (reloj) this.once('exit', () => bucle.quita(reloj));
      if (o.signal) { const al = () => { this.kill(); const e = conCodigo(Error, 'ABORT_ERR', 'The operation was aborted'); e.name = 'AbortError'; bucle.es(() => this.emit('error', e)); }; o.signal.aborted ? al() : o.signal.addEventListener('abort', al, { once: true }); }
    }
    kill(s = 'SIGTERM') { if (!this.h || this.h.fin) return false; this.killed = true; if (s === 'SIGKILL' || s === 9) this.h.acaba(null, 'SIGKILL'); else { this.h.dile({ tipo: 'senal', senal: s }); let oido = false; this.once('exit', () => { oido = true; }); real(() => { if (!oido && !this.h.oyo) this.h.acaba(null, s); }, 1500); } return true; }
    send(m, ...r) { const cb = r.findLast((x) => typeof x === 'function'); if (!this.connected) { const e = conCodigo(Error, 'ERR_IPC_CHANNEL_CLOSED', 'Channel closed'); bucle.nextTick(() => (cb ? cb(e) : this.emit('error', e))); return false; } this.h.dile({ tipo: 'mensaje', datos: JSON.parse(JSON.stringify(m)) }); return true; }
    disconnect() { this.connected = false; this.h?.dile({ tipo: 'suelta' }); bucle.es(() => this.emit('disconnect')); }
    ref() {} unref() {}
  }
  const lista = (a, o) => (Array.isArray(a) ? [a.map(String), o ?? {}] : [[], a ?? {}]);
  const spawn = (c, a, o) => { if (typeof c !== 'string') throw tipo('file', 'of type string', c); [a, o] = lista(a, o); return new Hijo(c, a, o); };
  const fork = (f, a, o) => { [a, o] = lista(a, o); return new Hijo(proceso.execPath, [f instanceof URL ? f.pathname : f, ...a], { stdio: o.silent ? 'pipe' : ['ignore', 'inherit', 'inherit'], ...o, ipc: true }); };
  const junta = (h, nombre, cb) => { const r = { stdout: '', stderr: '' }; let ya = false; for (const c of ['stdout', 'stderr']) h[c]?.setEncoding('utf8').on('data', (t) => { r[c] += t; }); const da = (e) => { if (!ya) { ya = true; if (e) Object.assign(e, r); cb?.(e, r.stdout, r.stderr); } };
    h.on('error', (e) => da(Object.assign(e, { cmd: nombre }))); h.on('close', (c, s) => { if (!c && !s) return da(null); const e = new Error(`Command failed: ${nombre}\n${r.stderr}`); Object.assign(e, { code: c, killed: h.killed, signal: s, cmd: nombre }); da(e); }); return h; };
  const execFile = (c, ...r) => { const cb = typeof r.at(-1) === 'function' ? r.pop() : undefined, [a, o] = lista(...r); return junta(new Hijo(c, a, o), [c, ...a].join(' '), cb); };
  const exec = (l, ...r) => { const cb = typeof r.at(-1) === 'function' ? r.pop() : undefined, p = (l.match(/"[^"]*"|'[^']*'|\S+/g) ?? []).map((x) => x.replace(/^(["'])(.*)\1$/, '$2')); if (p[0] === 'node' || p[0] === proceso.execPath) return junta(new Hijo(p[0], p.slice(1), r[0] ?? {}), l, cb);
    const h = new EventEmitter(), bien = p[0] === 'echo'; h.killed = false; bucle.es(() => { const er = `/bin/sh: 1: ${p[0]}: not found\n`; if (bien) cb?.(null, p.slice(1).join(' ') + '\n', ''); else cb?.(Object.assign(new Error(`Command failed: ${l}\n${er}`), { code: 127, killed: false, signal: null, cmd: l, stdout: '', stderr: er }), '', er); }); return h; };
  const child_process = { spawn, fork, exec, execFile, ChildProcess: Hijo };
  // Lo que me llega a mí de quien me lanzó
  const senal = (s) => { if (proceso.listenerCount(s)) bucle.es(() => proceso.emit(s, s, NUM[s])); else proceso.__muere(s); };
  if (yo.hijo) { proceso.pid = yo.hijo.pid; proceso.ppid = 4242; }
  if (yo.hijo?.ipc) { let s; proceso.connected = true; proceso.send = (m) => { if (!proceso.connected) throw conCodigo(Error, 'ERR_IPC_CHANNEL_CLOSED', 'Channel closed'); manda({ tipo: 'mensaje', datos: JSON.parse(JSON.stringify(m)) }); return true; }; const corta = () => { proceso.connected = false; s?.(); }; proceso.disconnect = () => { corta(); manda({ tipo: 'suelta' }); }; proceso.__corta = corta;
    proceso.on('newListener', (e) => { if (e === 'message' && !s && proceso.connected) bucle.retiene(new Promise((r) => { s = r; }), true); }); }
  const recibe = (d) => { if (bucle.muerto) return; if (d.tipo === 'mensaje') bucle.es(() => (yo.hilo ? puerto : proceso).emit('message', d.datos)); else if (d.tipo === 'senal') senal(d.senal); else if (d.tipo === 'suelta') { proceso.__corta?.(); bucle.es(() => proceso.emit('disconnect')); } else if (d.tipo === 'entrada') proceso.__entrada(d.texto); };
  proceso.kill = (p, s = 'SIGTERM') => { if (p === proceso.pid) { senal(s); return true; } throw Object.assign(new Error('kill ESRCH'), { errno: -3, code: 'ESRCH', syscall: 'kill' }); };
  const os = { EOL: '\n', platform: () => 'linux', type: () => 'Linux', arch: () => 'x64', release: () => '6.8.0', hostname: () => 'simulador', homedir: () => '/home/tu', tmpdir: () => '/tmp', availableParallelism: () => navigator.hardwareConcurrency || 4, cpus: () => Array.from({ length: navigator.hardwareConcurrency || 4 }, () => ({ model: 'simulado', speed: 0 })), totalmem: () => 8 * 2 ** 30, freemem: () => 4 * 2 ** 30, uptime: () => 3600, loadavg: () => [0, 0, 0], userInfo: () => ({ username: 'tu', homedir: '/home/tu' }), constants: { signals: NUM } };
  return { child_process, worker_threads, os, recibe };
}
