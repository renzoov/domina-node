import { Readable, Writable } from 'readable-stream';
import { Buffer } from 'buffer';
import path from 'path-browserify';
import EventEmitter from 'events';
import { tipo, conCodigo } from './bucle.js';
const TEXTO = { ENOENT: [-2, 'no such file or directory'], EEXIST: [-17, 'file already exists'], EISDIR: [-21, 'illegal operation on a directory'], ENOTDIR: [-20, 'not a directory'], ENOTEMPTY: [-39, 'directory not empty'] };
const falla = (code, syscall, ruta) => { const [errno, t] = TEXTO[code]; const e = new Error(`${code}: ${t}, ${syscall}${ruta === undefined ? '' : ` '${ruta}'`}`); e.errno = errno; e.code = code; e.syscall = syscall; if (ruta !== undefined) e.path = ruta; return e; };
class Stats { isFile() { return !!this._n; } isDirectory() { return !this._n; } isSymbolicLink() { return false; } isFIFO() { return false; } isSocket() { return false; } }
export function creaFs(bucle, archivos, cwd) {
  const nodos = new Map([['/', null]]);
  // Quien vigila una carpeta o un archivo se entera de cada cambio
  const vigias = new Set(), avisa = (p, que) => { for (const v of vigias) if (v.ruta === p || path.dirname(p) === v.ruta || (v.hondo && p.startsWith(v.ruta + '/'))) bucle.es(() => vigias.has(v) && v.emit('change', que, v.ruta === p ? path.basename(p) : path.relative(v.ruta, p))); };
  const abs = (r) => { if (r instanceof URL) r = decodeURIComponent(r.pathname); if (typeof r !== 'string') throw tipo('path', 'of type string or an instance of Buffer or URL', r); return path.resolve(cwd, r); };
  const carpeta = (d) => { if (!nodos.has(d)) { carpeta(path.dirname(d)); nodos.set(d, null); } };
  carpeta(cwd);
  for (const [n, t] of Object.entries(archivos)) { const r = abs(n); carpeta(path.dirname(r)); nodos.set(r, { datos: Buffer.from(t), mtime: bucle.fecha() }); }
  const cod = (o) => (typeof o === 'string' ? o : o?.encoding);
  const a = (d, o) => (typeof d === 'string' ? Buffer.from(d, cod(o) || 'utf8') : Buffer.from(d));
  const hijos = (d) => [...nodos.keys()].filter((k) => k !== d && path.dirname(k) === d).map((k) => path.basename(k)).sort();
  const ent = (name, c, r, p) => { const n = nodos.get(path.join(c, name)); return { name, parentPath: c === p ? String(r) : path.join(String(r), path.relative(p, c)), isFile: () => !!n, isDirectory: () => !n, isSymbolicLink: () => false }; };
  const S = {
    readFile(r, o) { const p = abs(r); if (!nodos.has(p)) throw falla('ENOENT', 'open', r); const n = nodos.get(p); if (!n) throw falla('EISDIR', 'read'); const b = Buffer.from(n.datos); return cod(o) ? b.toString(cod(o)) : b; },
    writeFile(r, d, o) { const p = abs(r); if (!nodos.has(path.dirname(p))) throw falla('ENOENT', 'open', r); if (nodos.get(p) === null) throw falla('EISDIR', 'open', r); if (o?.flag === 'wx' && nodos.has(p)) throw falla('EEXIST', 'open', r); const habia = nodos.get(p); nodos.set(p, { datos: a(d, o), mtime: bucle.fecha(), modo: habia?.modo ?? 0o644 }); avisa(p, habia ? 'change' : 'rename'); },
    appendFile(r, d, o) { const p = abs(r); S.writeFile(r, nodos.get(p) ? Buffer.concat([nodos.get(p).datos, a(d, o)]) : d, o); },
    mkdir(r, o) { const p = abs(r); if (nodos.has(p)) { if (o?.recursive) return undefined; throw falla('EEXIST', 'mkdir', r); } let primera = p; while (!nodos.has(path.dirname(primera))) primera = path.dirname(primera); if (!o?.recursive && !nodos.has(path.dirname(p))) throw falla('ENOENT', 'mkdir', r); carpeta(p); avisa(p, 'rename'); return o?.recursive ? primera : undefined; },
    mkdtemp(r) { const s = [...crypto.getRandomValues(new Uint8Array(6))].map((x) => 'abcdefghijklmnopqrstuvwxyzABCDEF'[x % 32]).join(''); carpeta(abs(r + s)); return r + s; },
    rmdir(r) { const p = abs(r); if (!nodos.has(p)) throw falla('ENOENT', 'rmdir', r); if (nodos.get(p)) throw falla('ENOTDIR', 'rmdir', r); if (hijos(p).length) throw falla('ENOTEMPTY', 'rmdir', r); nodos.delete(p); },
    chmod(r, m) { const p = abs(r); if (!nodos.has(p)) throw falla('ENOENT', 'chmod', r); if (nodos.get(p)) nodos.get(p).modo = typeof m === 'string' ? parseInt(m, 8) : m; },
    utimes(r, _, m) { const p = abs(r); if (!nodos.has(p)) throw falla('ENOENT', 'utime', r); if (nodos.get(p)) nodos.get(p).mtime = +new Date(m instanceof Date ? m : m * 1000); },
    cp(x, y, o) { const p = abs(x), q = abs(y); if (!nodos.has(p)) throw falla('ENOENT', 'lstat', x); if (nodos.get(p) === null && !o?.recursive) throw conCodigo(Error, 'ERR_FS_EISDIR', `Recursive option not enabled, cannot copy a directory: cp returned EISDIR (${x} is a directory (not copied)) ${x}`); carpeta(path.dirname(q)); for (const k of [...nodos.keys()]) if (k === p || k.startsWith(p + '/')) { const n = nodos.get(k); nodos.set(q + k.slice(p.length), n && { ...n, mtime: bucle.fecha() }); } },
    truncate(r, n = 0) { S.writeFile(r, S.readFile(r).subarray(0, n)); },
    readdir(r, o) { const p = abs(r); if (!nodos.has(p)) throw falla('ENOENT', 'scandir', r); if (nodos.get(p)) throw falla('ENOTDIR', 'scandir', r); if (o?.recursive) { const todo = [], cola = [p]; while (cola.length) { const c = cola.shift(); for (const h of hijos(c)) { const k = path.join(c, h); todo.push(o.withFileTypes ? ent(h, c, r, p) : path.relative(p, k)); if (!nodos.get(k)) cola.push(k); } } return todo; } return o?.withFileTypes ? hijos(p).map((name) => ent(name, p, r, p)) : hijos(p); },
    stat(r) { const p = abs(r); if (!nodos.has(p)) throw falla('ENOENT', 'stat', r); const n = nodos.get(p); return Object.assign(Object.defineProperty(new Stats(), '_n', { value: n }), { dev: 1, ino: 1, nlink: 1, uid: 1000, gid: 1000, atimeMs: n?.mtime ?? 0, ctimeMs: n?.mtime ?? 0, atime: new Date(n?.mtime ?? 0), ctime: new Date(n?.mtime ?? 0), size: n ? n.datos.length : 0, mode: n ? 0o100000 | (n.modo ?? 0o644) : 0o40755, mtimeMs: n?.mtime ?? 0, mtime: new Date(n?.mtime ?? 0), birthtime: new Date(n?.mtime ?? 0), }); },
    access(r) { if (!nodos.has(abs(r))) throw falla('ENOENT', 'access', r); },
    unlink(r) { const p = abs(r); if (!nodos.has(p)) throw falla('ENOENT', 'unlink', r); nodos.delete(p); avisa(p, 'rename'); },
    lstat(r) { return S.stat(r); }, realpath(r) { S.access(r); return abs(r); },
    rename(x, y) { const p = abs(x), q = abs(y); if (!nodos.has(p)) { const e = falla('ENOENT', 'rename', x); e.message += ` -> '${y}'`; e.dest = y; throw e; } for (const k of [...nodos.keys()]) if (k === p || k.startsWith(p + '/')) { nodos.set(q + k.slice(p.length), nodos.get(k)); nodos.delete(k); } avisa(p, 'rename'); avisa(q, 'rename'); },
    copyFile(x, y) { S.writeFile(y, S.readFile(x)); },
    rm(r, o) { const p = abs(r); if (!nodos.has(p)) { if (o?.force) return; throw falla('ENOENT', 'lstat', r); } if (nodos.get(p) === null && !o?.recursive) { const e = conCodigo(Error, 'ERR_FS_EISDIR', `Path is a directory: rm returned EISDIR (is a directory) ${r}`); e.name = 'SystemError'; throw e; } avisa(p, 'rename'); for (const k of [...nodos.keys()]) if (k === p || k.startsWith(p + '/')) nodos.delete(k); },
  };
  const VUELTAS = { readFile: 3 };
  const fs = { existsSync: (r) => { try { return nodos.has(abs(r)); } catch { return false; } } }, promises = {};
  for (const [n, f] of Object.entries(S)) {
    fs[n + 'Sync'] = f;
    fs[n] = (...x) => { const cb = x.pop(); if (typeof cb !== 'function') throw tipo('cb', 'of type function', cb); if (x[0] !== undefined) abs(x[0]); bucle.es(() => { let v; try { v = f(...x); } catch (e) { return cb(e); } n === 'writeFile' || n === 'appendFile' || v === undefined ? cb(null) : cb(null, v); }, VUELTAS[n] ?? 1); };
    promises[n] = (...x) => new Promise((si, no) => { try { if (x[0] !== undefined) abs(x[0]); } catch (e) { return no(e); } bucle.es(() => { try { si(f(...x)); } catch (e) { no(e); } }, VUELTAS[n] ?? 1); });
  }
  // Patrones: ** cualquier profundidad, * un tramo, ? una letra, {a,b} opciones
  const patron = (g) => new RegExp('^' + g.replace(/[.+^$()|\\]/g, '\\$&').replace(/\*\*\/|\*\*|\*|\?|\{|\}|,/g, (m) => ({ '**/': '(?:[^/]+/)*', '**': '.*', '*': '[^/]*', '?': '[^/]', '{': '(?:', '}': ')', ',': '|' })[m]) + '$');
  const busca = (g, o = {}) => { const base = abs(o.cwd ?? '.'), rs = [g].flat().map(patron), no = typeof o.exclude === 'function' ? o.exclude : (() => { const x = (o.exclude ?? []).map(patron); return (f) => x.some((r) => r.test(f)); })(); return S.readdir(base, { recursive: true }).filter((f) => rs.some((r) => r.test(f)) && !f.split('/').some((_, i, t) => no(t.slice(0, i + 1).join('/')))); };
  fs.globSync = busca; fs.glob = (g, o, cb = o) => bucle.es(() => cb(null, busca(g, typeof o === 'function' ? {} : o))); promises.glob = async function* (g, o) { await new Promise((r) => bucle.es(r)); yield* busca(g, o); };
  class Vigia extends EventEmitter { constructor(r, o) { super(); this.ruta = abs(r); if (!nodos.has(this.ruta)) throw Object.assign(falla('ENOENT', 'watch', r), { filename: r }); this.hondo = o?.recursive; vigias.add(this); if (o?.persistent !== false) bucle.retiene(new Promise((s) => { this.suelta = s; })); } close() { if (vigias.delete(this)) { this.suelta?.(); bucle.cierre(() => this.emit('close')); } } unref() { this.suelta?.(); return this; } ref() { return this; } }
  fs.watch = (r, o, cb) => { if (typeof o === 'function') { cb = o; o = {}; } const v = new Vigia(r, o); if (cb) v.on('change', cb); return v; };
  promises.watch = async function* (r, o) { const v = new Vigia(r, o); try { for await (const [eventType, filename] of EventEmitter.on(v, 'change')) yield { eventType, filename }; } finally { v.close(); } };
  // Archivo abierto: recuerda por donde va
  const turno = (f) => new Promise((si, no) => bucle.es(() => { try { si(f()); } catch (e) { no(e); } }));
  let fd = 20;
  promises.open = (r, flags = 'r') => turno(() => {
    const p = abs(r), hay = nodos.has(p); if (!hay && flags[0] === 'r') throw falla('ENOENT', 'open', r); if (hay && flags.includes('x')) throw falla('EEXIST', 'open', r); if (!hay || flags[0] === 'w') S.writeFile(r, ''); let pos = 0; const mio = fd++; let abierto = true;
    const con = (f) => (...x) => turno(() => { if (!abierto) throw Object.assign(new Error('file closed'), { code: 'EBADF', syscall: 'read' }); return f(...x); });
    const h = { fd: mio, readFile: con((o) => { const d = S.readFile(r).subarray(pos); pos = Infinity; return cod(o) ? d.toString(cod(o)) : d; }), writeFile: con((d, o) => S.writeFile(r, d, o)), appendFile: con((d, o) => S.appendFile(r, d, o)), stat: con(() => S.stat(r)), sync: con(() => {}), datasync: con(() => {}), truncate: con((n) => S.truncate(r, n)),
      write: con((d, o) => { const b = a(d, typeof o === 'string' ? o : undefined), v = S.readFile(r), i = flags[0] === 'a' ? v.length : typeof o === 'number' && typeof d === 'string' ? o : pos; S.writeFile(r, Buffer.concat([v.subarray(0, i), Buffer.alloc(Math.max(0, i - v.length)), b, v.subarray(i + b.length)])); pos = i + b.length; return { bytesWritten: b.length, buffer: d }; }),
      read: con((b, off, largo, en) => { if (b && !ArrayBuffer.isView(b)) { off = b.offset; largo = b.length; en = b.position; b = b.buffer; } b ??= Buffer.alloc(16384); const i = en ?? pos, t = S.readFile(r).subarray(i, i + (largo ?? b.length - (off ?? 0))); b.set(t, off ?? 0); if (en == null) pos += t.length; return { bytesRead: t.length, buffer: b }; }),
      close: () => turno(() => { abierto = false; }), createReadStream: (o) => new ReadStream(r, o), createWriteStream: (o) => new WriteStream(r, { flags, ...o }), async *readLines() { const l = S.readFile(r).toString('utf8').split(/\r?\n/); if (l.at(-1) === '') l.pop(); for (const x of l) { await new Promise((s) => bucle.es(s)); yield x; } } };
    if (Symbol.asyncDispose) h[Symbol.asyncDispose] = h.close; return h;
  });
  class ReadStream extends Readable {
    constructor(r, o = {}) { if (typeof o === 'string') o = { encoding: o }; super({ highWaterMark: 65536, ...o }); this.path = r; this.bytesRead = 0; this.pos = o.start ?? 0; this.fin = o.end ?? Infinity; }
    _construct(cb) { bucle.es(() => { try { this.b = S.readFile(this.path); cb(); this.emit('open', 3); this.emit('ready'); } catch (e) { cb(e); } }); }
    _read(n) { bucle.es(() => { const t = this.b.subarray(this.pos, Math.min(this.pos + n, this.fin + 1)); this.pos += t.length; this.bytesRead += t.length; this.push(t.length ? Buffer.from(t) : null); }); }
  }
  class WriteStream extends Writable {
    constructor(r, o = {}) { if (typeof o === 'string') o = { encoding: o }; super({ decodeStrings: true, ...o }); this.path = r; this.bytesWritten = 0; this.flags = o.flags ?? 'w'; }
    _construct(cb) { bucle.es(() => { try { if (this.flags !== 'a') S.writeFile(this.path, ''); cb(); this.emit('open', 3); this.emit('ready'); } catch (e) { cb(e); } }); }
    _write(t, c, cb) { bucle.es(() => { S.appendFile(this.path, t); this.bytesWritten += t.length; cb(); }); }
  }
  fs.createReadStream = (r, o) => new ReadStream(r, o); fs.createWriteStream = (r, o) => new WriteStream(r, o);
  Object.assign(fs, { Stats, ReadStream, WriteStream }); fs.promises = promises; fs.constants = promises.constants = { F_OK: 0, R_OK: 4, W_OK: 2, X_OK: 1 };
  const copia = () => Object.fromEntries([...nodos].filter(([k, n]) => n && k.startsWith(cwd + '/')).map(([k, n]) => [k.slice(cwd.length + 1), new Uint8Array(n.datos)]));
  const antes = new Map([...nodos].map(([k, n]) => [k, n?.datos])), cambios = () => ({ hay: Object.fromEntries([...nodos].filter(([k, n]) => (n ? antes.get(k) !== n.datos : !antes.has(k))).map(([k, n]) => [k, n && new Uint8Array(n.datos)])), no: [...antes.keys()].filter((k) => !nodos.has(k)) });
  const trae = ({ hay, no }) => { for (const [k, d] of Object.entries(hay)) { carpeta(d ? path.dirname(k) : k); if (d) nodos.set(k, { datos: Buffer.from(d), mtime: bucle.fecha() }); } no.forEach((k) => nodos.delete(k)); };
  return { fs, promises, nodos, disco: { copia, cambios, trae } };
}
