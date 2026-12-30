import EventEmitter from 'events';
import { Readable, Writable } from 'readable-stream';
import { Buffer } from 'buffer';
import { conCodigo } from './bucle.js';
import { SUELTA, creaRed, lector } from './red.js';
import { creaWebSocket } from './ws.js';
export const STATUS_CODES = { 200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content', 206: 'Partial Content', 301: 'Moved Permanently', 302: 'Found', 303: 'See Other', 304: 'Not Modified', 307: 'Temporary Redirect', 308: 'Permanent Redirect', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 413: 'Payload Too Large', 415: 'Unsupported Media Type', 422: 'Unprocessable Entity', 429: 'Too Many Requests', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout' };
const VACIOS = new Set([101, 204, 205, 304]);
export function creaHttp(bucle) {
  const puertos = new Map(); let libre = 49152;
  class IncomingMessage extends Readable {
    constructor(cab) { super({ read() {} }); this.httpVersion = '1.1'; this.headers = {}; this.rawHeaders = []; this.complete = false; for (const [k, v] of cab) { this.headers[k.toLowerCase()] = v; this.rawHeaders.push(k, v); } }
    entrega(trozos) { const sig = () => { if (this.destroyed) return; if (trozos.length) { this.push(Buffer.from(trozos.shift())); bucle.es(sig); } else { this.complete = true; this.push(null); } }; bucle.es(sig); }
  }
  class ServerResponse extends Writable {
    constructor(req, salida) { super({ decodeStrings: true }); this.empieza(req, salida); }
    empieza(req, salida) { this.req = req; this.salida = salida; this.socket = this.connection = req.socket; this.statusCode = 200; this.statusMessage = undefined; this.headersSent = false; this.cab = new Map(); this.sendDate = true; }
    assignSocket(s) { this.socket = this.connection = s; } detachSocket() {} get _hasBody() { return this.req.method !== 'HEAD' && !VACIOS.has(this.statusCode); }
    comprueba(q) { if (this.headersSent) throw conCodigo(Error, 'ERR_HTTP_HEADERS_SENT', `Cannot ${q} headers after they are sent to the client`); }
    setHeader(n, v) { this.comprueba('set'); if (v === undefined) throw conCodigo(TypeError, 'ERR_HTTP_INVALID_HEADER_VALUE', `Invalid value "undefined" for header "${n}"`); this.cab.set(n.toLowerCase(), [n, v]); return this; }
    getHeader(n) { return this.cab.get(n.toLowerCase())?.[1]; } hasHeader(n) { return this.cab.has(n.toLowerCase()); }
    getHeaders() { return Object.fromEntries([...this.cab].map(([k, [, v]]) => [k, v])); } getHeaderNames() { return [...this.cab.keys()]; }
    removeHeader(n) { this.comprueba('remove'); this.cab.delete(n.toLowerCase()); }
    writeHead(c, m, h) { this.comprueba('write'); if (typeof m !== 'string') { h = m; m = undefined; } if (!(c >= 100 && c <= 999)) throw conCodigo(RangeError, 'ERR_HTTP_INVALID_STATUS_CODE', `Invalid status code: ${c}`); this.statusCode = c; if (m) this.statusMessage = m; for (const [k, v] of Object.entries(h ?? {})) this.setHeader(k, v); const l = this.largo; this.largo = undefined; this.envia(l); return this; }
    get finished() { return this.writableEnded; } get _header() { return this.headersSent ? `HTTP/1.1 ${this.statusCode} ${this.statusMessage}\r\n${[...this.cab.values()].map(([n, v]) => `${n}: ${v}\r\n`).join('')}\r\n` : null; } _implicitHeader() { this.writeHead(this.statusCode); } appendHeader(n, v) { const a = this.getHeader(n); return this.setHeader(n, a === undefined ? v : [a, v].flat()); } setHeaders(h) { for (const [k, v] of h) this.setHeader(k, v); return this; }
    flushHeaders() { if (!this.headersSent) this._implicitHeader(); }
    envia(largo) {
      this.headersSent = true; this.statusMessage ??= STATUS_CODES[this.statusCode] ?? 'unknown';
      if (this.sendDate && !this.hasHeader('date')) this.cab.set('date', ['Date', new Date(bucle.fecha()).toUTCString()]);
      if (!this.hasHeader('connection')) { this.cab.set('connection', ['Connection', 'keep-alive']); this.cab.set('keep-alive', ['Keep-Alive', 'timeout=5']); }
      if (!this.hasHeader('content-length') && !this.hasHeader('transfer-encoding') && !VACIOS.has(this.statusCode)) largo === undefined ? this.cab.set('transfer-encoding', ['Transfer-Encoding', 'chunked']) : this.cab.set('content-length', ['Content-Length', String(largo)]);
      this.salida.cabecera(this.statusCode, this.statusMessage, [...this.cab.values()].flatMap(([n, v]) => (Array.isArray(v) ? v.map((x) => [n, x]) : [[n, String(v)]])));
    }
    write(t, c, cb) { if (!this.headersSent && !this.writableEnded) this._implicitHeader(); return super.write(t, c, cb); }
    end(t, c, cb) { if (typeof t === 'function') { cb = t; t = undefined; } if (!this.headersSent && !this.writableEnded) { this.largo = t == null ? 0 : typeof t === 'string' ? Buffer.byteLength(t, typeof c === 'string' ? c : undefined) : t.length; this._implicitHeader(); } if (t != null) super.write(t, typeof c === 'string' ? c : undefined); return super.end(cb); }
    _write(t, c, cb) { bucle.es(() => { if (this.req.method !== 'HEAD' && !VACIOS.has(this.statusCode)) this.salida.trozo(new Uint8Array(t)); cb(); }); }
    _final(cb) { bucle.es(() => { this.salida.fin(); cb(); }); }
    _destroy(e, cb) { if (!this.writableFinished) this.salida.corta(); cb(e); }
  }
  // En Node, ServerResponse es una función y hay paquetes que la llaman sin new (light-my-request)
  const NADA = { cabecera() {}, trozo() {}, fin() {}, corta() {} };
  function Respuesta(req) { if (!new.target && !(this instanceof ServerResponse)) return new ServerResponse(req, NADA); Writable.call(this, { decodeStrings: true }); this.empieza(req, NADA); } Respuesta.prototype = ServerResponse.prototype;
  class Server extends EventEmitter {
    constructor(o, f) { super(); if (typeof o === 'function') f = o; if (f) this.on('request', f); this.listening = false; this.activas = 0; }
    listen(p, ...r) { const cb = r.findLast((x) => typeof x === 'function'); if (p && typeof p === 'object') p = p.port; if (typeof p === 'function') p = 0; if (cb) this.once('listening', cb);
      p = Number(p) || libre++;
      if (puertos.has(p)) { const e = Object.assign(new Error(`listen EADDRINUSE: address already in use :::${p}`), { code: 'EADDRINUSE', errno: -98, syscall: 'listen', address: '::', port: p }); bucle.nextTick(() => this.emit('error', e)); return this; }
      puertos.set(p, this); this.puerto = p; this.listening = true; this.suelta = null; bucle.retiene(new Promise((s) => { this.suelta = s; })); bucle.nextTick(() => this.emit('listening')); return this; }
    address() { return this.listening ? { address: '::', family: 'IPv6', port: this.puerto } : null; }
    close(cb) { if (!this.listening) { if (cb) bucle.nextTick(cb, conCodigo(Error, 'ERR_SERVER_NOT_RUNNING', 'Server is not running.')); return this; } if (cb) this.once('close', cb); this.listening = false; puertos.delete(this.puerto); this.cerrando = true; this.quiza(); return this; }
    quiza() { if (this.cerrando && !this.activas) { this.cerrando = false; bucle.cierre(() => this.emit('close')); this.suelta(); } }
    recibe(s) { this.emit('connection', s); sirveTcp(this, s); }
    setTimeout(ms, f) { this.timeout = ms; if (f) this.on('timeout', f); return this; } ref() { return this; } unref() { return this; }
    closeAllConnections() {} closeIdleConnections() {}
  }
  // Envia una peticion a un servidor simulado. `salida` recibe la respuesta.
  function envia({ puerto, metodo, url, cabeceras, trozos, nueva }, salida, sinServidor) {
    const s = puertos.get(puerto);
    if (!s) { bucle.es(() => { const una = (d) => Object.assign(new Error(`connect ECONNREFUSED ${d}:${puerto}`), { errno: -111, code: 'ECONNREFUSED', syscall: 'connect', address: d, port: puerto }); sinServidor(una('127.0.0.1')); }); return; }
    if (s instanceof NetServer) { let corta; bucle.es(() => { corta = pideTcp(s, { metodo, url, cabeceras, trozos }, salida, sinServidor); }); return () => corta?.(); }
    const c = { corta() {} }; bucle.es(() => { if (!nueva && s.ociosas > 0) s.ociosas--; else s.emit('connection', { remoteAddress: '::1', on() { return this; }, once() { return this; }, setTimeout() {}, end() {}, destroy() {} }); const fin = salida.fin; if (!nueva) salida.fin = () => { s.ociosas = (s.ociosas ?? 0) + 1; fin(); }; c.corta = sirve(s, { metodo, url, cabeceras, trozos }, salida); }); return () => c.corta();
  }
  function sirve(s, { metodo, url, cabeceras, trozos }, salida) {
    s.activas++; let req, res;
    {
      req = new IncomingMessage(cabeceras); req.method = metodo; req.url = url; req.socket = req.connection = Object.assign(new EventEmitter(), { remoteAddress: '::1', remotePort: 50000, readable: true, writable: true, encrypted: false, setTimeout() {}, setNoDelay() {}, setKeepAlive() {}, end() {}, destroy() {}, address: () => ({ address: '::1', port: s.puerto }) }); req.setTimeout = () => req;
      const listo = () => { s.activas--; s.quiza(); };
      res = new ServerResponse(req, { cabecera: salida.cabecera, trozo: salida.trozo, fin() { salida.fin(); listo(); }, corta() { salida.corta(); listo(); } });
      s.emit('request', req, res); req.entrega(trozos);
    }
    return () => { if (!res.writableFinished) { if (!req.readableEnded) req.destroy(req.listenerCount('error') ? Object.assign(new Error('aborted'), { code: 'ECONNRESET' }) : undefined); res.destroy(); } };
  }
  const { sirveTcp, pideTcp, NetServer, ...red } = creaRed(bucle, puertos, sirve, sube);
  // La petición pide cambiar de protocolo: el servidor se queda con la conexión
  function sube(s, { metodo, url, cabeceras }, socket, resto) { s.activas++; socket.once('close', () => { s.activas--; s.quiza(); }); const req = new IncomingMessage(cabeceras); req.method = metodo; req.url = url; req.socket = req.connection = socket; req.complete = true; req.push(null); s.emit('upgrade', req, socket, resto); }
  // El lado del cliente: http.request con «Connection: Upgrade»
  function pideSubir(req, o, cab, puerto, listo) {
    const s = new red.net.Socket(); let r; const da = (t) => l.da(t), mal = (e) => req.destroy(e), corte = () => mal(Object.assign(new Error('socket hang up'), { code: 'ECONNRESET' }));
    const l = lector({ respuesta: true, cabecera(p, h) { const [, c, m] = p.match(/^HTTP\/1\.[01] (\d{3}) ?(.*)$/); r = new IncomingMessage(h); r.statusCode = Number(c); r.statusMessage = m; r.socket = s; if (c === '101') return SUELTA; s.off('end', corte); req.__corta = null; listo(); req.emit('response', r); return VACIOS.has(r.statusCode); }, trozo(t) { r.push(Buffer.from(t)); }, fin() { r.complete = true; r.push(null); s.end(); }, mal: corte,
      suelta(resto) { s.off('data', da); s.off('error', mal); s.off('end', corte); req.__corta = null; listo(); s.readableFlowing = null; if (!req.emit('upgrade', r, s, resto)) s.destroy(); } });
    s.on('data', da); s.on('error', mal); s.on('end', corte); req.socket = s; s.connect(puerto); s.once('connect', () => s.write(`${o.method ?? 'GET'} ${o.path ?? '/'} HTTP/1.1\r\n${[['Host', `${o.hostname ?? o.host ?? 'localhost'}:${puerto}`], ...cab].map(([k, v]) => `${k}: ${v}\r\n`).join('')}\r\n`)); return () => s.destroy();
  }
  // El navegador esconde Set-Cookie en las respuestas; Node la enseña
  const conGalletas = (h, g) => { if (!g.length) return; const e = h.entries.bind(h), get = h.get.bind(h), has = h.has.bind(h), es = (k) => String(k).toLowerCase() === 'set-cookie', todas = () => [...e(), ...g.map((v) => ['set-cookie', v])].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)); const m = { getSetCookie: () => [...g], get: (k) => (es(k) ? g.join(', ') : get(k)), has: (k) => es(k) || has(k), entries: () => todas()[Symbol.iterator](), [Symbol.iterator]: () => todas()[Symbol.iterator](), keys: () => todas().map(([k]) => k)[Symbol.iterator](), values: () => todas().map(([, v]) => v)[Symbol.iterator](), forEach: (f) => todas().forEach(([k, v]) => f(v, k, h)) }; for (const k of Reflect.ownKeys(m)) Object.defineProperty(h, k, { value: m[k], enumerable: false }); };
  // Como Node: sigue hasta 20 redirecciones, y solo 307 y 308 repiten el método y el cuerpo
  async function fetchSimulado(entrada, op) {
    const modo = op?.redirect ?? (entrada instanceof Request ? entrada.redirect : 'follow');
    for (let n = 0; ; n++) {
      const r = await unaPeticion(entrada, op), l = r.headers.get('location'); if (![301, 302, 303, 307, 308].includes(r.status) || !l || modo === 'manual') { if (n) Object.defineProperty(r, 'redirected', { value: true }); return r; }
      if (modo === 'error') throw new TypeError('fetch failed', { cause: new Error('unexpected redirect') }); if (n === 20) throw new TypeError('fetch failed', { cause: new Error('redirect count exceeded') }); r.body?.cancel().catch(() => {});
      const m = (op?.method ?? (entrada instanceof Request ? entrada.method : 'GET')).toUpperCase(), h = new Headers(op?.headers ?? (entrada instanceof Request ? entrada.headers : undefined)), hacia = new URL(l, r.url), cambia = (r.status === 303 && m !== 'HEAD') || ((r.status === 301 || r.status === 302) && m === 'POST'); if (hacia.origin !== new URL(r.url).origin) for (const k of ['authorization', 'cookie', 'host']) h.delete(k); if (cambia) for (const k of ['content-type', 'content-length']) h.delete(k);
      op = { ...op, method: cambia && m !== 'GET' ? 'GET' : m, body: cambia ? undefined : op?.body, headers: h, signal: op?.signal ?? (entrada instanceof Request ? entrada.signal : undefined) }; entrada = hacia.href;
    }
  }
  async function unaPeticion(entrada, op) {
    const senal = op?.signal ?? (entrada instanceof Request ? entrada.signal : null); if (senal?.aborted) throw senal.reason; let corta, ctl, alCortar; const cortado = new Promise((_, no) => { alCortar = () => { bucle.es(() => bucle.es(() => corta?.())); ctl?.error(senal.reason); ctl = null; no(senal.reason); }; }); cortado.catch(() => {}); senal?.addEventListener('abort', alCortar, { once: true }); op = op && { ...op, signal: undefined };
    const pet = new Request(entrada, { ...op, ...(op?.body ? { duplex: 'half' } : {}) }); const u = new URL(pet.url);
    const cuerpo = op?.body != null || pet.body ? new Uint8Array(await pet.arrayBuffer()) : null;
    const suyas = new Headers(op?.headers ?? (entrada instanceof Request ? entrada.headers : undefined)); for (const [k, v] of pet.headers) if (!suyas.has(k)) suyas.set(k, v); // el navegador descarta «cookie» en un Request
    const cab = [['host', u.host], ['connection', 'keep-alive'], ...suyas]; if (cuerpo) cab.push(['content-length', String(cuerpo.length)]);
    for (const [k, v] of [['accept', '*/*'], ['accept-language', '*'], ['sec-fetch-mode', 'cors'], ['user-agent', 'node'], ['accept-encoding', 'gzip, deflate']]) if (!suyas.has(k)) cab.push([k, v]);
    return Promise.race([cortado, new Promise((si, no) => {
      corta = envia({ puerto: Number(u.port) || 80, metodo: pet.method, url: u.pathname + u.search, cabeceras: cab, trozos: cuerpo?.length ? [cuerpo] : [] }, {
        cabecera(status, statusText, headers) { const flujo = VACIOS.has(status) || pet.method === 'HEAD' ? null : new ReadableStream({ start(c) { ctl = c; }, cancel() { ctl = null; bucle.es(() => corta?.()); } }); const comp = flujo && headers.find(([k]) => k.toLowerCase() === 'content-encoding')?.[1]; const r = new Response(/^(gzip|deflate)$/.test(comp) ? flujo.pipeThrough(new DecompressionStream(comp)) : flujo, { status, statusText, headers }); conGalletas(r.headers, headers.filter(([k]) => k.toLowerCase() === 'set-cookie').map(([, v]) => v)); Object.defineProperty(r, 'url', { value: pet.url }); bucle.es(() => si(r)); },
        trozo(t) { bucle.es(() => ctl?.enqueue(t)); }, fin() { bucle.es(() => { ctl?.close(); ctl = null; senal?.removeEventListener('abort', alCortar); }); }, corta() { bucle.es(() => ctl?.error(new TypeError('terminated'))); },
      }, (causa) => no(new TypeError('fetch failed', { cause: causa })));
    })]);
  }
  function request(a, b, c) {
    let o = {}, cb = c; if (typeof a === 'string' || a instanceof URL) { const u = new URL(a); o = { hostname: u.hostname, port: u.port, path: u.pathname + u.search }; if (typeof b === 'function') cb = b; else Object.assign(o, b); } else { o = a; cb = b; }
    const t = []; const cab = Object.entries(o.headers ?? {}).map(([k, v]) => [k, String(v)]); const puerto = Number(o.port) || 80;
    const req = new Writable({ write(x, _, s) { t.push(new Uint8Array(x)); s(); }, final(s) {
      if (cab.some(([k]) => /^upgrade$/i.test(k))) { req.__corta = pideSubir(req, o, cab, puerto, s); return; } let r; req.__corta = envia({ puerto, nueva: o.agent && !o.agent.keepAlive, metodo: o.method ?? 'GET', url: o.path ?? '/', cabeceras: [...cab, ['Host', `${o.hostname ?? o.host ?? 'localhost'}:${puerto}`], ['Connection', 'keep-alive']], trozos: t }, {
        cabecera(st, m, h) { r = new IncomingMessage(h); r.statusCode = st; r.statusMessage = m; bucle.es(() => { req.emit('response', r); }); }, trozo(x) { bucle.es(() => r.push(Buffer.from(x))); }, fin() { bucle.es(() => { r.complete = true; r.push(null); }); }, corta() { bucle.es(() => r.destroy(Object.assign(new Error('aborted'), { code: 'ECONNRESET' }))); },
      }, (e) => req.destroy(e)); s(); } });
    req.setTimeout = (ms, f) => { if (f) req.once('timeout', f); const x = bucle.temporizador(() => req.emit('timeout'), ms, [], false); req.once('response', () => bucle.quita(x)); req.once('close', () => bucle.quita(x)); return req; }; if (o.timeout) req.setTimeout(o.timeout); const mata = req.destroy; req.destroy = (e) => { req.__corta?.(); return mata.call(req, e); }; o.signal?.addEventListener('abort', () => req.destroy(Object.assign(conCodigo(Error, 'ABORT_ERR', 'The operation was aborted'), { name: 'AbortError' })), { once: true });
    req.abort = () => { req.aborted = true; req.destroy(); }; req.setHeader = (k, v) => { cab.push([k, String(v)]); }; if (cb) req.once('response', cb); return req;
  }
  class Agent { constructor(o = {}) { this.keepAlive = !!o.keepAlive; this.options = o; } destroy() {} }
  const http = { Agent, globalAgent: new Agent({ keepAlive: true }), createServer: (o, f) => new Server(o, f), Server, IncomingMessage, ServerResponse: Respuesta, STATUS_CODES, METHODS: 'ACL BIND CHECKOUT CONNECT COPY DELETE GET HEAD LINK LOCK M-SEARCH MERGE MKACTIVITY MKCALENDAR MKCOL MOVE NOTIFY OPTIONS PATCH POST PROPFIND PROPPATCH PURGE PUT QUERY REBIND REPORT SEARCH SOURCE SUBSCRIBE TRACE UNBIND UNLINK UNLOCK UNSUBSCRIBE'.split(' '), maxHeaderSize: 16384, validateHeaderName() {}, validateHeaderValue() {}, request, get: (...a) => { const r = request(...a); r.end(); return r; } };
  return { http, ...red, WebSocket: creaWebSocket(request, bucle), fetch: (...a) => bucle.retiene(fetchSimulado(...a)) };
}
