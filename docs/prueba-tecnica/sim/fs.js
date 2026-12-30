import { Readable, Writable } from 'readable-stream';
import { Buffer } from 'buffer';
import path from 'path-browserify';
import { tipo } from './bucle.js';
const TEXTO = { ENOENT: [-2, 'no such file or directory'], EEXIST: [-17, 'file already exists'], EISDIR: [-21, 'illegal operation on a directory'], ENOTDIR: [-20, 'not a directory'], ENOTEMPTY: [-39, 'directory not empty'] };
const falla = (code, syscall, ruta) => { const [errno, t] = TEXTO[code]; const e = new Error(`${code}: ${t}, ${syscall}${ruta === undefined ? '' : ` '${ruta}'`}`); e.errno = errno; e.code = code; e.syscall = syscall; if (ruta !== undefined) e.path = ruta; return e; };
export function creaFs(bucle, archivos, cwd) {
  const nodos = new Map([['/', null]]);
  const abs = (r) => { if (r instanceof URL) r = decodeURIComponent(r.pathname); if (typeof r !== 'string') throw tipo('path', 'of type string or an instance of Buffer or URL', r); return path.resolve(cwd, r); };
  const carpeta = (d) => { if (!nodos.has(d)) { carpeta(path.dirname(d)); nodos.set(d, null); } };
  carpeta(cwd);
  for (const [n, t] of Object.entries(archivos)) { const r = abs(n); carpeta(path.dirname(r)); nodos.set(r, { datos: Buffer.from(t), mtime: bucle.fecha() }); }
  const cod = (o) => (typeof o === 'string' ? o : o?.encoding);
  const a = (d, o) => (typeof d === 'string' ? Buffer.from(d, cod(o) || 'utf8') : Buffer.from(d));
  const hijos = (d) => [...nodos.keys()].filter((k) => k !== d && path.dirname(k) === d).map((k) => path.basename(k)).sort();
  const S = {
    readFile(r, o) { const p = abs(r); if (!nodos.has(p)) throw falla('ENOENT', 'open', r); const n = nodos.get(p); if (!n) throw falla('EISDIR', 'read'); const b = Buffer.from(n.datos); return cod(o) ? b.toString(cod(o)) : b; },
    writeFile(r, d, o) { const p = abs(r); if (!nodos.has(path.dirname(p))) throw falla('ENOENT', 'open', r); if (nodos.get(p) === null) throw falla('EISDIR', 'open', r); if (o?.flag === 'wx' && nodos.has(p)) throw falla('EEXIST', 'open', r); nodos.set(p, { datos: a(d, o), mtime: bucle.fecha() }); },
    appendFile(r, d, o) { const p = abs(r); S.writeFile(r, nodos.get(p) ? Buffer.concat([nodos.get(p).datos, a(d, o)]) : d, o); },
    mkdir(r, o) { const p = abs(r); if (nodos.has(p)) { if (o?.recursive) return undefined; throw falla('EEXIST', 'mkdir', r); } if (!o?.recursive && !nodos.has(path.dirname(p))) throw falla('ENOENT', 'mkdir', r); carpeta(p); },
    readdir(r, o) { const p = abs(r); if (!nodos.has(p)) throw falla('ENOENT', 'scandir', r); if (nodos.get(p)) throw falla('ENOTDIR', 'scandir', r); return o?.withFileTypes ? hijos(p).map((name) => ({ name, parentPath: r, isFile: () => !!nodos.get(path.join(p, name)), isDirectory: () => !nodos.get(path.join(p, name)) })) : hijos(p); },
    stat(r) { const p = abs(r); if (!nodos.has(p)) throw falla('ENOENT', 'stat', r); const n = nodos.get(p); return { size: n ? n.datos.length : 0, mtimeMs: n?.mtime ?? 0, mtime: new Date(n?.mtime ?? 0), isFile: () => !!n, isDirectory: () => !n }; },
    access(r) { if (!nodos.has(abs(r))) throw falla('ENOENT', 'access', r); },
    unlink(r) { const p = abs(r); if (!nodos.has(p)) throw falla('ENOENT', 'unlink', r); nodos.delete(p); },
    rename(x, y) { const p = abs(x), q = abs(y); if (!nodos.has(p)) { const e = falla('ENOENT', 'rename', x); e.message += ` -> '${y}'`; e.dest = y; throw e; } for (const k of [...nodos.keys()]) if (k === p || k.startsWith(p + '/')) { nodos.set(q + k.slice(p.length), nodos.get(k)); nodos.delete(k); } },
    copyFile(x, y) { S.writeFile(y, S.readFile(x)); },
    rm(r, o) { const p = abs(r); if (!nodos.has(p)) { if (o?.force) return; throw falla('ENOENT', 'lstat', r); } for (const k of [...nodos.keys()]) if (k === p || k.startsWith(p + '/')) nodos.delete(k); },
  };
  const VUELTAS = { readFile: 3 };
  const fs = { existsSync: (r) => { try { return nodos.has(abs(r)); } catch { return false; } } }, promises = {};
  for (const [n, f] of Object.entries(S)) {
    fs[n + 'Sync'] = f;
    fs[n] = (...x) => { const cb = x.pop(); if (typeof cb !== 'function') throw tipo('cb', 'of type function', cb); if (x[0] !== undefined) abs(x[0]); bucle.es(() => { let v; try { v = f(...x); } catch (e) { return cb(e); } n === 'writeFile' || n === 'appendFile' || v === undefined ? cb(null) : cb(null, v); }, VUELTAS[n] ?? 1); };
    promises[n] = (...x) => new Promise((si, no) => { try { if (x[0] !== undefined) abs(x[0]); } catch (e) { return no(e); } bucle.es(() => { try { si(f(...x)); } catch (e) { no(e); } }, VUELTAS[n] ?? 1); });
  }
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
  fs.promises = promises; fs.constants = promises.constants = { F_OK: 0, R_OK: 4, W_OK: 2, X_OK: 1 };
  return { fs, promises, nodos };
}
