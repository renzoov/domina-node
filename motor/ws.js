// El `WebSocket` global de Node: el cliente, con la misma forma que en el navegador. Habla por los TCP del simulador.
import { Buffer } from 'buffer';
import { sha1 } from '@noble/hashes/legacy.js';
export function creaWebSocket(request, bucle) {
  const LLAVE = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', azar = (n) => Buffer.from(globalThis.crypto.getRandomValues(new Uint8Array(n)));
  const trama = (op, d) => { const n = d.length, c = Buffer.alloc(n < 126 ? 2 : n < 65536 ? 4 : 10), m = azar(4); c[0] = 0x80 | op; c[1] = 0x80 | (n < 126 ? n : n < 65536 ? 126 : 127); if (n > 65535) c.writeBigUInt64BE(BigInt(n), 2); else if (n > 125) c.writeUInt16BE(n, 2); return Buffer.concat([c, m, Buffer.from(d.map((x, i) => x ^ m[i & 3]))]); };
  const mal = (t, n = 'SyntaxError') => new DOMException(t, n);
  class WebSocket extends EventTarget {
    #s; #b = Buffer.alloc(0); #partes = []; #op = 0; #fin = [1006, '', false]; #enviado = false; #en = {};
    constructor(url, op = []) {
      super(); let u; try { u = new URL(url); } catch { throw mal(`Invalid URL: ${url}`); } u.protocol = u.protocol.replace('http', 'ws'); if (!/^wss?:$/.test(u.protocol)) throw mal(`Expected a ws: or wss: protocol, got ${u.protocol}`);
      const protos = typeof op === 'string' ? [op] : Array.isArray(op) ? op : [op.protocols ?? []].flat(), cab = Array.isArray(op) || typeof op === 'string' ? {} : Object.fromEntries(new Headers(op.headers ?? {}));
      this.url = u.href; this.readyState = 0; this.protocol = ''; this.extensions = ''; this.binaryType = 'blob'; this.bufferedAmount = 0; for (const t of ['url', 'binaryType', 'bufferedAmount']) Object.defineProperty(this, t, { enumerable: false });
      const clave = azar(16).toString('base64'), acepta = Buffer.from(sha1(Buffer.from(clave + LLAVE))).toString('base64');
      const falla = () => { if (this.readyState === 3) return; this.readyState = 3; this.dispatchEvent(new ErrorEvent('error', { message: 'Received network error or non-101 status code.' })); this.#cierra(); };
      const r = request({ hostname: u.hostname, port: u.port || 80, path: u.pathname + u.search, headers: { ...cab, 'Sec-WebSocket-Key': clave, 'Sec-WebSocket-Version': '13', connection: 'upgrade', upgrade: 'websocket', ...(protos.length ? { 'Sec-WebSocket-Protocol': protos.join(', ') } : {}) } });
      r.on('error', falla); r.on('response', (x) => { x.resume(); falla(); }); r.on('upgrade', (x, s, resto) => {
        if (x.headers['sec-websocket-accept'] !== acepta) { s.destroy(); return falla(); }
        this.#s = s; this.readyState = 1; this.protocol = x.headers['sec-websocket-protocol'] ?? ''; s.on('error', () => {}); s.on('close', () => { if (this.readyState < 3) { this.readyState = 3; if (!this.#fin[2]) this.dispatchEvent(new ErrorEvent('error', { message: '' })); this.#cierra(); } });
        this.dispatchEvent(new Event('open')); s.on('data', (t) => this.#lee(t)); if (resto.length) this.#lee(resto);
      }); r.end();
    }
    #cierra() { const [code, reason, wasClean] = this.#fin; this.dispatchEvent(new CloseEvent('close', { code, reason, wasClean })); }
    #lee(t) { let b = this.#b = Buffer.concat([this.#b, t]); for (;;) {
      if (b.length < 2) return; let n = b[1] & 127, i = 2; if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); i = 4; } else if (n === 127) { if (b.length < 10) return; n = Number(b.readBigUInt64BE(2)); i = 10; } if (b.length < i + n) return;
      const fin = b[0] & 128, op = b[0] & 15, d = Buffer.from(b.subarray(i, i + n)); b = this.#b = b.subarray(i + n);
      if (op === 9) this.#s.write(trama(10, d)); else if (op === 8) { this.#fin = [d.length > 1 ? d.readUInt16BE(0) : 1005, d.subarray(2).toString(), true]; if (!this.#enviado) { this.#enviado = true; this.#s.write(trama(8, d.subarray(0, 2))); } this.readyState = 2; this.#s.end(); return; }
      else if (op < 3) { if (op) this.#op = op; this.#partes.push(d); if (fin) { const x = Buffer.concat(this.#partes); this.#partes = []; const ab = () => new Uint8Array(x).buffer; if (this.readyState === 1) this.dispatchEvent(new MessageEvent('message', { data: this.#op === 1 ? x.toString() : this.binaryType === 'blob' ? new Blob([ab()]) : ab(), origin: new URL(this.url).origin })); } }
    } }
    send(d) { if (this.readyState === 0) throw mal('Sent before connected.', 'InvalidStateError'); if (this.readyState > 1) return; if (d instanceof Blob) { bucle.retiene(d.arrayBuffer().then((x) => this.send(x))); return; } const bin = d instanceof ArrayBuffer || ArrayBuffer.isView(d); this.#s.write(trama(bin ? 2 : 1, bin ? Buffer.from(d.buffer ?? d, d.byteOffset ?? 0, d.byteLength) : Buffer.from(String(d)))); }
    close(code, reason = '') { if (code !== undefined && code !== 1000 && !(code >= 3000 && code <= 4999)) throw mal('invalid code', 'InvalidAccessError'); if (this.readyState > 1) return; if (!this.#s) { this.readyState = 2; return; } this.readyState = 2; this.#enviado = true; const d = Buffer.alloc(code === undefined ? 0 : 2); if (code !== undefined) d.writeUInt16BE(code, 0); this.#s.write(trama(8, Buffer.concat([d, Buffer.from(reason)]))); }
    get [Symbol.toStringTag]() { return 'WebSocket'; }
  }
  for (const [i, k] of ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].entries()) for (const o of [WebSocket, WebSocket.prototype]) Object.defineProperty(o, k, { value: i, enumerable: true });
  for (const t of ['open', 'message', 'close', 'error']) { const g = new WeakMap(); Object.defineProperty(WebSocket.prototype, 'on' + t, { get() { return g.get(this)?.f ?? null; }, set(f) { const v = g.get(this); if (v) this.removeEventListener(t, v.h); if (typeof f === 'function') { const h = (e) => f.call(this, e); g.set(this, { f, h }); this.addEventListener(t, h); } else g.delete(this); } }); }
  return WebSocket;
}
