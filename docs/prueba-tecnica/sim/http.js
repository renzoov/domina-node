import EventEmitter from 'events';
import { Readable, Writable } from 'readable-stream';
import { Buffer } from 'buffer';
import { conCodigo } from './bucle.js';
export const STATUS_CODES = { 200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content', 206: 'Partial Content', 301: 'Moved Permanently', 302: 'Found', 303: 'See Other', 304: 'Not Modified', 307: 'Temporary Redirect', 308: 'Permanent Redirect', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 413: 'Payload Too Large', 415: 'Unsupported Media Type', 422: 'Unprocessable Entity', 429: 'Too Many Requests', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout' };
const VACIOS = new Set([101, 204, 205, 304]);
export function creaHttp(bucle) {
  const puertos = new Map(); let libre = 49152;
  class IncomingMessage extends Readable {
    constructor(cab) { super({ read() {} }); this.httpVersion = '1.1'; this.headers = {}; this.rawHeaders = []; this.complete = false; for (const [k, v] of cab) { this.headers[k.toLowerCase()] = v; this.rawHeaders.push(k, v); } }
    entrega(trozos) { const sig = () => { if (this.destroyed) return; if (trozos.length) { this.push(Buffer.from(trozos.shift())); bucle.es(sig); } else { this.complete = true; this.push(null); } }; bucle.es(sig); }
  }
  class ServerResponse extends Writable {
    constructor(req, salida) { super({ decodeStrings: true }); this.req = req; this.salida = salida; this.statusCode = 200; this.statusMessage = undefined; this.headersSent = false; this.cab = new Map(); this.sendDate = true; }
    comprueba(q) { if (this.headersSent) throw conCodigo(Error, 'ERR_HTTP_HEADERS_SENT', `Cannot ${q} headers after they are sent to the client`); }
    setHeader(n, v) { this.comprueba('set'); if (v === undefined) throw conCodigo(TypeError, 'ERR_HTTP_INVALID_HEADER_VALUE', `Invalid value "undefined" for header "${n}"`); this.cab.set(n.toLowerCase(), [n, v]); return this; }
    getHeader(n) { return this.cab.get(n.toLowerCase())?.[1]; } hasHeader(n) { return this.cab.has(n.toLowerCase()); }
    getHeaders() { return Object.fromEntries([...this.cab].map(([k, [, v]]) => [k, v])); } getHeaderNames() { return [...this.cab.keys()]; }
    removeHeader(n) { this.comprueba('remove'); this.cab.delete(n.toLowerCase()); }
    writeHead(c, m, h) { this.comprueba('write'); if (typeof m !== 'string') { h = m; m = undefined; } if (!(c >= 100 && c <= 999)) throw conCodigo(RangeError, 'ERR_HTTP_INVALID_STATUS_CODE', `Invalid status code: ${c}`); this.statusCode = c; if (m) this.statusMessage = m; for (const [k, v] of Object.entries(h ?? {})) this.setHeader(k, v); this.envia(); return this; }
    flushHeaders() { if (!this.headersSent) this.envia(); }
    envia(largo) {
      this.headersSent = true; this.statusMessage ??= STATUS_CODES[this.statusCode] ?? 'unknown';
      if (!this.hasHeader('date')) this.cab.set('date', ['Date', new Date(bucle.fecha()).toUTCString()]);
      if (!this.hasHeader('connection')) { this.cab.set('connection', ['Connection', 'keep-alive']); this.cab.set('keep-alive', ['Keep-Alive', 'timeout=5']); }
      if (!this.hasHeader('content-length') && !this.hasHeader('transfer-encoding') && !VACIOS.has(this.statusCode)) largo === undefined ? this.cab.set('transfer-encoding', ['Transfer-Encoding', 'chunked']) : this.cab.set('content-length', ['Content-Length', String(largo)]);
      this.salida.cabecera(this.statusCode, this.statusMessage, [...this.cab.values()].flatMap(([n, v]) => (Array.isArray(v) ? v.map((x) => [n, x]) : [[n, String(v)]])));
    }
    write(t, c, cb) { if (!this.headersSent && !this.writableEnded) this.envia(); return super.write(t, c, cb); }
    end(t, c, cb) { if (typeof t === 'function') { cb = t; t = undefined; } if (!this.headersSent && !this.writableEnded) { const b = t == null ? 0 : typeof t === 'string' ? Buffer.byteLength(t) : t.length; this.envia(b); } if (t != null) super.write(t, typeof c === 'string' ? c : undefined); return super.end(cb); }
    _write(t, c, cb) { bucle.es(() => { if (this.req.method !== 'HEAD' && !VACIOS.has(this.statusCode)) this.salida.trozo(new Uint8Array(t)); cb(); }); }
    _final(cb) { bucle.es(() => { this.salida.fin(); cb(); }); }
    _destroy(e, cb) { if (!this.writableFinished) this.salida.corta(); cb(e); }
  }
  class Server extends EventEmitter {
    constructor(o, f) { super(); if (typeof o === 'function') f = o; if (f) this.on('request', f); this.listening = false; this.activas = 0; }
    listen(p, ...r) { const cb = r.findLast((x) => typeof x === 'function'); if (p && typeof p === 'object') p = p.port; if (typeof p === 'function') p = 0; if (cb) this.once('listening', cb);
      p = Number(p) || libre++;
      if (puertos.has(p)) { const e = Object.assign(new Error(`listen EADDRINUSE: address already in use :::${p}`), { code: 'EADDRINUSE', errno: -98, syscall: 'listen', address: '::', port: p }); bucle.nextTick(() => this.emit('error', e)); return this; }
      puertos.set(p, this); this.puerto = p; this.listening = true; this.suelta = null; bucle.retiene(new Promise((s) => { this.suelta = s; })); bucle.nextTick(() => this.emit('listening')); return this; }
    address() { return this.listening ? { address: '::', family: 'IPv6', port: this.puerto } : null; }
    close(cb) { if (!this.listening) { if (cb) bucle.nextTick(cb, conCodigo(Error, 'ERR_SERVER_NOT_RUNNING', 'Server is not running.')); return this; } if (cb) this.once('close', cb); this.listening = false; puertos.delete(this.puerto); this.cerrando = true; this.quiza(); return this; }
    quiza() { if (this.cerrando && !this.activas) { this.cerrando = false; bucle.cierre(() => this.emit('close')); this.suelta(); } }
    closeAllConnections() {} closeIdleConnections() {}
  }
  // Envia una peticion a un servidor simulado. `salida` recibe la respuesta.
  function envia({ puerto, metodo, url, cabeceras, trozos }, salida, sinServidor) {
    const s = puertos.get(puerto);
    if (!s) { bucle.es(() => { const una = (d) => Object.assign(new Error(`connect ECONNREFUSED ${d}:${puerto}`), { errno: -111, code: 'ECONNREFUSED', syscall: 'connect', address: d, port: puerto }); sinServidor(una('127.0.0.1')); }); return; }
    s.activas++;
    bucle.es(() => {
      const req = new IncomingMessage(cabeceras); req.method = metodo; req.url = url; req.socket = { remoteAddress: '::1', destroy() {} };
      const listo = () => { s.activas--; s.quiza(); };
      const res = new ServerResponse(req, { cabecera: salida.cabecera, trozo: salida.trozo, fin() { salida.fin(); listo(); }, corta() { salida.corta(); listo(); } });
      s.emit('request', req, res); req.entrega(trozos);
    });
  }
  async function fetchSimulado(entrada, op) {
    const pet = new Request(entrada, { ...op, ...(op?.body ? { duplex: 'half' } : {}) }); const u = new URL(pet.url);
    const cuerpo = op?.body != null || pet.body ? new Uint8Array(await pet.arrayBuffer()) : null;
    const cab = [['host', u.host], ['connection', 'keep-alive'], ...pet.headers]; if (cuerpo) cab.push(['content-length', String(cuerpo.length)]);
    for (const [k, v] of [['accept', '*/*'], ['accept-language', '*'], ['user-agent', 'node']]) if (!pet.headers.has(k)) cab.push([k, v]);
    return new Promise((si, no) => {
      let ctl;
      envia({ puerto: Number(u.port) || 80, metodo: pet.method, url: u.pathname + u.search, cabeceras: cab, trozos: cuerpo?.length ? [cuerpo] : [] }, {
        cabecera(status, statusText, headers) { const flujo = VACIOS.has(status) || pet.method === 'HEAD' ? null : new ReadableStream({ start(c) { ctl = c; } }); const r = new Response(flujo, { status, statusText, headers }); Object.defineProperty(r, 'url', { value: pet.url }); bucle.es(() => si(r)); },
        trozo(t) { bucle.es(() => ctl?.enqueue(t)); }, fin() { bucle.es(() => ctl?.close()); }, corta() { bucle.es(() => ctl?.error(new TypeError('terminated'))); },
      }, (causa) => no(new TypeError('fetch failed', { cause: causa })));
    });
  }
  function request(a, b, c) {
    let o = {}, cb = c; if (typeof a === 'string' || a instanceof URL) { const u = new URL(a); o = { hostname: u.hostname, port: u.port, path: u.pathname + u.search }; if (typeof b === 'function') cb = b; else Object.assign(o, b); } else { o = a; cb = b; }
    const t = []; const cab = Object.entries(o.headers ?? {}).map(([k, v]) => [k, String(v)]); const puerto = Number(o.port) || 80;
    const req = new Writable({ write(x, _, s) { t.push(new Uint8Array(x)); s(); }, final(s) {
      let r; envia({ puerto, metodo: o.method ?? 'GET', url: o.path ?? '/', cabeceras: [...cab, ['Host', `${o.hostname ?? o.host ?? 'localhost'}:${puerto}`], ['Connection', 'keep-alive']], trozos: t }, {
        cabecera(st, m, h) { r = new IncomingMessage(h); r.statusCode = st; r.statusMessage = m; bucle.es(() => { req.emit('response', r); }); }, trozo(x) { bucle.es(() => r.push(Buffer.from(x))); }, fin() { bucle.es(() => { r.complete = true; r.push(null); }); }, corta() { bucle.es(() => r.destroy(Object.assign(new Error('aborted'), { code: 'ECONNRESET' }))); },
      }, (e) => req.destroy(e)); s(); } });
    req.setHeader = (k, v) => { cab.push([k, String(v)]); }; if (cb) req.once('response', cb); return req;
  }
  const http = { createServer: (o, f) => new Server(o, f), Server, IncomingMessage, ServerResponse, STATUS_CODES, METHODS: ['DELETE', 'GET', 'HEAD', 'OPTIONS', 'PATCH', 'POST', 'PUT'], request, get: (...a) => { const r = request(...a); r.end(); return r; } };
  return { http, fetch: (...a) => bucle.retiene(fetchSimulado(...a)) };
}
