// node:zlib y node:readline para el simulador. Comprime de verdad, con lo que trae el navegador.
import EventEmitter from 'events';
import { Transform } from 'readable-stream';
import { Buffer } from 'buffer';
import { gzipSync, gunzipSync, zlibSync, unzlibSync } from 'fflate';
export function creaZlib(bucle) {
  const pasa = async (S, f, d) => { const c = new S(f), w = c.writable.getWriter(); w.write(new Uint8Array(Buffer.from(d))).catch(() => {}); w.close().catch(() => {}); const t = [], l = c.readable.getReader(); for (;;) { const { value, done } = await l.read(); if (done) return Buffer.concat(t); t.push(Buffer.from(value)); } };
  const mal = () => Object.assign(new Error('incorrect header check'), { errno: -3, code: 'Z_DATA_ERROR' }), hace = (S, f) => (d) => bucle.retiene(pasa(S, f, d).catch(() => { throw mal(); }), true);
  const M = { gzip: hace(CompressionStream, 'gzip'), gunzip: hace(DecompressionStream, 'gzip'), deflate: hace(CompressionStream, 'deflate'), inflate: hace(DecompressionStream, 'deflate') };
  const C = Object.fromEntries(['Gzip', 'Gunzip', 'Deflate', 'Inflate', 'DeflateRaw', 'InflateRaw', 'Unzip', 'BrotliCompress', 'BrotliDecompress'].map((n) => [n, class extends Transform {}]));
  const crea = (S, f, K) => () => {
    const c = new S(f), w = c.writable.getWriter(), l = c.readable.getReader(); let listo;
    const t = new K({ transform(x, _, s) { bucle.retiene(w.write(new Uint8Array(x)), true).then(() => s(), () => s(mal())); }, flush(s) { listo = s; bucle.retiene(w.close(), true).catch(() => s(mal())); } });
    (async () => { try { for (;;) { const { value, done } = await l.read(); if (done) break; t.push(Buffer.from(value)); } listo?.(); } catch { t.destroy(mal()); } })(); return t;
  };
  const z = { ...C, constants: { Z_NO_FLUSH: 0, Z_SYNC_FLUSH: 2, Z_FINISH: 4, Z_BEST_SPEED: 1, Z_BEST_COMPRESSION: 9, Z_DEFAULT_COMPRESSION: -1, BROTLI_PARAM_QUALITY: 1 }, createGzip: crea(CompressionStream, 'gzip', C.Gzip), createGunzip: crea(DecompressionStream, 'gzip', C.Gunzip), createDeflate: crea(CompressionStream, 'deflate', C.Deflate), createInflate: crea(DecompressionStream, 'deflate', C.Inflate), createUnzip: crea(DecompressionStream, 'gzip', C.Unzip) };
  const ya = (f) => (d) => { try { return Buffer.from(f(new Uint8Array(Buffer.from(d)))); } catch { throw mal(); } }; Object.assign(z, { gzipSync: ya(gzipSync), gunzipSync: ya(gunzipSync), deflateSync: ya(zlibSync), inflateSync: ya(unzlibSync) });
  for (const [n, f] of Object.entries(M)) z[n] = (d, o, cb = o) => f(d).then((r) => cb(null, r), cb); z.__promesas = M; return z;
}
export function creaReadline(proceso) {
  class Interface extends EventEmitter {
    constructor({ input, output }) {
      super(); this.input = input; this.output = output; this.cola = []; this.pide = null; let resto = ''; const linea = (l) => { if (this.pide) { const p = this.pide; this.pide = null; p(l); } else { this.cola.push(l); this.emit('line', l); } };
      input.setEncoding?.('utf8'); input.on('data', (t) => { const p = (resto + t).split(/\r?\n/); resto = p.pop(); p.forEach(linea); }); input.on('end', () => { if (resto) linea(resto); this.close(); }); input.on('error', (e) => this.emit('error', e)); this.on('newListener', () => {});
    }
    close() { if (this.closed) return; this.closed = true; this.input.pause?.(); this.emit('close'); }
    [Symbol.asyncIterator]() { const c = [], q = []; let fin = this.closed; this.cola.length = 0; this.on('line', (l) => (q.length ? q.shift()({ value: l, done: false }) : c.push(l))); this.on('close', () => { fin = true; q.forEach((r) => r({ value: undefined, done: true })); }); return { next: () => (c.length ? Promise.resolve({ value: c.shift(), done: false }) : fin ? Promise.resolve({ value: undefined, done: true }) : new Promise((r) => q.push(r))), return: async () => { this.close(); return { done: true }; } }; }
    question(t, cb) { (this.output ?? proceso.stdout).write(t); const r = (l) => { cb(l); }; if (this.cola.length) r(this.cola.shift()); else this.pide = r; }
  }
  const rl = { createInterface: (a, b) => new Interface(a.on ? { input: a, output: b } : a), Interface };
  class InterfaceP extends Interface { question(t) { return new Promise((r) => super.question(t, r)); } }
  rl.promises = { createInterface: (a, b) => new InterfaceP(a.on ? { input: a, output: b } : a), Interface: InterfaceP }; return rl;
}
