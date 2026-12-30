// node:net y node:dns. Las conexiones van y vienen dentro del simulador, y HTTP viaja como texto cuando un lado es TCP.
import EventEmitter from 'events';
import { Duplex } from 'readable-stream';
import { Buffer } from 'buffer';
import { conCodigo } from './bucle.js';
const FIN = Buffer.from('\r\n\r\n');
/** Lo que devuelve `cabecera` cuando la conexión deja de hablar HTTP (WebSocket): el resto de los bytes va a `suelta` */
export const SUELTA = Symbol('suelta');
/** Lee mensajes HTTP de un flujo de bytes. `cab(primera, cabeceras)` devuelve si no lleva cuerpo. */
export function lector({ cabecera, trozo, fin, mal, respuesta, suelta }) {
  let b = Buffer.alloc(0), modo = 'cab', falta = 0;
  const acaba = () => { modo = 'cab'; fin(); };
  const sigue = () => { for (;;) {
    if (modo === 'fuera') return;
    if (modo === 'cab') { while (b.length > 1 && b[0] === 13 && b[1] === 10) b = b.subarray(2); const i = b.indexOf(FIN); if (i < 0) { if (b.length && !respuesta && !/^[A-Z]{1,10}( |$)/.test(b.subarray(0, 12).toString('latin1'))) mal(); return; }
      const [p, ...l] = b.subarray(0, i).toString('latin1').split('\r\n'); b = b.subarray(i + 4); if (!(respuesta ? /^HTTP\/1\.[01] \d{3}/ : /^[A-Z]+ \S+ HTTP\/1\.[01]$/).test(p) || l.some((x) => !/^[^\s:]+:/.test(x))) return mal();
      const h = l.map((x) => { const j = x.indexOf(':'); return [x.slice(0, j), x.slice(j + 1).trim()]; }), de = (n) => h.find(([k]) => k.toLowerCase() === n)?.[1]; const vacio = cabecera(p, h); if (vacio === SUELTA) { const resto = b; b = Buffer.alloc(0); modo = 'fuera'; suelta(resto); return; }
      if (vacio) { acaba(); continue; } if (/chunked/i.test(de('transfer-encoding') ?? '')) modo = 'talla'; else if (de('content-length') !== undefined) { falta = Number(de('content-length')); modo = 'largo'; if (!falta) acaba(); } else if (respuesta) modo = 'todo'; else acaba(); continue; }
    if (modo === 'todo') { if (b.length) trozo(b); b = Buffer.alloc(0); return; }
    if (modo === 'largo') { if (!b.length) return; const t = b.subarray(0, falta); b = b.subarray(falta); falta -= t.length; trozo(t); if (!falta) acaba(); continue; }
    const i = b.indexOf('\r\n'); if (modo === 'talla') { if (i < 0) return; falta = parseInt(b.subarray(0, i).toString(), 16); b = b.subarray(i + 2); modo = falta ? 'pieza' : 'cola'; continue; }
    if (modo === 'pieza') { if (b.length < falta + 2) return; trozo(b.subarray(0, falta)); b = b.subarray(falta + 2); modo = 'talla'; continue; }
    if (i < 0) return; b = b.subarray(i + 2); acaba();
  } };
  return { da(t) { b = Buffer.concat([b, t]); sigue(); }, cierra() { if (modo === 'todo') acaba(); else if (modo !== 'cab') mal(); }, get libre() { return modo === 'cab' && !b.length; } };
}
export function creaRed(bucle, puertos, sirve, sube) {
  let libre = 50100;
  class Socket extends Duplex {
    constructor() { super({ allowHalfOpen: false }); this.connecting = false; this.bytesRead = 0; this.bytesWritten = 0; }
    ata(par, puerto, suyo) { this.par = par; this.remotePort = puerto; this.localPort = suyo; this.remoteAddress = '127.0.0.1'; this.remoteFamily = 'IPv4'; bucle.retiene(new Promise((r) => this.once('close', r))); const e = this.espera; this.espera = null; e?.(); }
    connect(...a) { const cb = typeof a.at(-1) === 'function' ? a.pop() : null; let [p, h] = a; if (p && typeof p === 'object') { h = p.host; p = p.port; } if (cb) this.once('connect', cb); this.connecting = true; const s = puertos.get(Number(p)); bucle.es(() => { if (this.destroyed) return; this.connecting = false;
      if (!s) return this.destroy(Object.assign(new Error(`connect ECONNREFUSED ${!h || h === 'localhost' ? '127.0.0.1' : h}:${p}`), { errno: -111, code: 'ECONNREFUSED', syscall: 'connect', address: '127.0.0.1', port: Number(p) }));
      const o = new Socket(), mio = libre++; o.ata(this, mio, Number(p)); this.ata(o, Number(p), mio); s.recibe(o); this.emit('connect'); this.emit('ready'); }); return this; }
    _read() {} _write(t, c, cb) { if (!this.par) { this.espera = () => this._write(t, c, cb); return; } this.bytesWritten += t.length; const p = this.par; bucle.es(() => { if (!p.destroyed && !p.readableEnded) { p.bytesRead += t.length; p.push(Buffer.from(t)); cb(); } else cb(Object.assign(new Error('write ECONNRESET'), { errno: -104, code: 'ECONNRESET', syscall: 'write' })); }); }
    _final(cb) { if (!this.par) { this.espera = () => this._final(cb); return; } const p = this.par; bucle.es(() => { if (!p.destroyed) { p.push(null); if (!p.readableLength) p.read(); } cb(); }); }
    _destroy(e, cb) { if (this.reloj) bucle.quita(this.reloj); const p = this.par; if (p && !p.destroyed && !this.writableFinished) bucle.es(() => { if (!p.destroyed && !p.readableEnded) p.push(null); }); cb(e); }
    setNoDelay() { return this; } setKeepAlive() { return this; } ref() { return this; } unref() { return this; } address() { return { address: '127.0.0.1', family: 'IPv4', port: this.localPort }; }
  }
  Socket.prototype.setTimeout = function (ms, f) { if (f) this.once('timeout', f); if (this.reloj) bucle.quita(this.reloj); this.reloj = null; if (ms) { const vuelve = () => { this.reloj?.refresh?.(); }; this.reloj = bucle.temporizador(() => this.emit('timeout'), ms, [], false); if (!this.vigila) { this.vigila = true; const p = this.push; this.push = (...a) => { vuelve(); return p.apply(this, a); }; } } return this; };
  class Server extends EventEmitter {
    constructor(o, f) { super(); if (typeof o === 'function') f = o; if (f) this.on('connection', f); this.listening = false; this.vivas = 0; }
    listen(p, ...r) { const cb = r.findLast((x) => typeof x === 'function'); if (p && typeof p === 'object') p = p.port; if (cb) this.once('listening', cb); p = Number(p) || libre++;
      if (puertos.has(p)) { const e = Object.assign(new Error(`listen EADDRINUSE: address already in use :::${p}`), { code: 'EADDRINUSE', errno: -98, syscall: 'listen', address: '::', port: p }); bucle.nextTick(() => this.emit('error', e)); return this; }
      puertos.set(p, this); this.puerto = p; this.listening = true; bucle.retiene(new Promise((s) => { this.suelta = s; })); bucle.nextTick(() => this.emit('listening')); return this; }
    recibe(s) { this.vivas++; s.once('close', () => { this.vivas--; this.quiza(); }); this.emit('connection', s); }
    address() { return this.listening ? { address: '::', family: 'IPv6', port: this.puerto } : null; } getConnections(cb) { bucle.es(() => cb(null, this.vivas)); }
    close(cb) { if (!this.listening) { if (cb) bucle.nextTick(cb, conCodigo(Error, 'ERR_SERVER_NOT_RUNNING', 'Server is not running.')); return this; } if (cb) this.once('close', cb); this.listening = false; puertos.delete(this.puerto); this.cerrando = true; this.quiza(); return this; }
    quiza() { if (this.cerrando && !this.vivas) { this.cerrando = false; bucle.cierre(() => this.emit('close')); this.suelta(); } } ref() { return this; } unref() { this.suelta?.(); return this; }
  }
  const connect = (...a) => new Socket().connect(...a);
  const isIPv4 = (t) => /^(\d{1,3})(\.\d{1,3}){3}$/.test(t) && t.split('.').every((n) => n < 256), isIPv6 = (t) => /^[\da-f:]+$/i.test(t) && t.includes('::') || /^([\da-f]{1,4}:){7}[\da-f]{1,4}$/i.test(t);
  // Rangos de direcciones: cada IP es un número grande y su familia
  const numero = (t, f) => { if (f === 'ipv4') return t.split('.').reduce((n, x) => n * 256n + BigInt(x), 0n); if (t.includes('.')) { const i = t.lastIndexOf(':') + 1, n = numero(t.slice(i), 'ipv4'); t = t.slice(0, i) + (n >> 16n).toString(16) + ':' + (n & 65535n).toString(16); } const [a, b] = t.split('::'), x = a ? a.split(':') : [], y = b ? b.split(':') : []; return [...x, ...(b === undefined ? [] : Array(8 - x.length - y.length).fill('0')), ...y].reduce((n, h) => n * 65536n + BigInt('0x' + h), 0n); };
  class BlockList { #r = []; rules = []; #pon(f, a, b, regla) { this.#r.unshift([f, a, b]); this.rules.unshift(regla); }
    addAddress(t, f = 'ipv4') { const n = numero(t, f); this.#pon(f, n, n, `Address: ${f === 'ipv4' ? 'IPv4' : 'IPv6'} ${t}`); } addRange(a, b, f = 'ipv4') { this.#pon(f, numero(a, f), numero(b, f), `Range: ${f === 'ipv4' ? 'IPv4' : 'IPv6'} ${a}-${b}`); }
    addSubnet(t, bits, f = 'ipv4') { const resto = BigInt((f === 'ipv4' ? 32 : 128) - bits), n = (numero(t, f) >> resto) << resto; this.#pon(f, n, n + (1n << resto) - 1n, `Subnet: ${f === 'ipv4' ? 'IPv4' : 'IPv6'} ${t}/${bits}`); }
    check(t, f = 'ipv4') { const n = numero(t, f), hay = (g, m) => this.#r.some(([x, a, b]) => x === g && m >= a && m <= b); return hay(f, n) || (f === 'ipv6' && n >> 32n === 0xffffn && hay('ipv4', n & 0xffffffffn)); } }
  const net = { BlockList, createServer: (o, f) => new Server(o, f), Server, Socket, connect, createConnection: connect, isIP: (t) => (isIPv4(t) ? 4 : isIPv6(t) ? 6 : 0), isIPv4, isIPv6 };
  // Un cliente TCP habla con un servidor de node:http
  const sirveTcp = (servidor, s) => {
    let cola = Promise.resolve(), pet = null; const l = lector({
      cabecera(p, h) { const [metodo, url] = p.split(' '); if (!h.some(([k]) => k.toLowerCase() === 'host')) { s.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); pet = { nada: true }; return; } if (servidor.listenerCount('upgrade') && h.some(([k, v]) => /^connection$/i.test(k) && /upgrade/i.test(v)) && h.some(([k]) => /^upgrade$/i.test(k))) { pet = { metodo, url, cabeceras: h }; return SUELTA; } pet = { metodo, url, cabeceras: h, trozos: [] }; }, trozo(t) { pet.trozos?.push(t); },
      fin() { const q = pet; if (q.nada) return; cola = cola.then(() => new Promise((sig) => { let por = false; const cierra = q.cabeceras.some(([k, v]) => /^connection$/i.test(k) && /close/i.test(v)); sirve(servidor, q, { cabecera(c, m, h) { por = h.some(([k]) => /transfer-encoding/i.test(k)); if (cierra) h = h.filter(([k]) => !/^keep-alive$/i.test(k)).map(([k, v]) => (/^connection$/i.test(k) ? [k, 'close'] : [k, v])); s.write(`HTTP/1.1 ${c} ${m}\r\n${h.map(([k, v]) => `${k}: ${v}\r\n`).join('')}\r\n`); }, trozo(t) { if (por) s.write(t.length.toString(16) + '\r\n'); s.write(Buffer.from(t)); if (por) s.write('\r\n'); }, fin() { if (por) s.write('0\r\n\r\n'); if (cierra) s.end(); sig(); }, corta() { s.destroy(); sig(); } }); })); },
      suelta(resto) { s.off('data', da); s.off('error', nada); s.readableFlowing = null; sube(servidor, pet, s, resto); },
      mal() { s.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); } });
    const da = (t) => l.da(t), nada = () => {}; s.on('data', da); s.on('error', nada);
  };
  // Un cliente HTTP habla con un servidor de node:net
  const pideTcp = (servidor, { metodo, url, cabeceras, trozos }, salida, falla) => {
    const s = new Socket(), o = new Socket(), mio = libre++; o.ata(s, mio, servidor.puerto); s.ata(o, servidor.puerto, mio); let hubo = false, ya = false;
    const mal = (e) => { if (ya) return; ya = true; hubo ? salida.corta() : falla(e); s.destroy(); }, otra = () => Object.assign(new Error('other side closed'), { code: 'UND_ERR_SOCKET' });
    const l = lector({ respuesta: true, cabecera(p, h) { hubo = true; const [, c, m] = p.match(/^HTTP\/1\.[01] (\d{3}) ?(.*)$/); salida.cabecera(Number(c), m, h); return metodo === 'HEAD' || c === '204' || c === '304'; }, trozo: (t) => salida.trozo(new Uint8Array(t)), fin() { ya = true; salida.fin(); s.end(); }, mal: () => mal(Object.assign(new Error('Response does not match the HTTP/1.1 protocol'), { code: 'HPE_INVALID_CONSTANT' })) });
    s.on('data', (t) => ya || l.da(t)); s.on('end', () => { if (ya) return; if (hubo) l.cierra(); else mal(otra()); }); s.on('error', mal); servidor.recibe(o);
    s.write(`${metodo} ${url} HTTP/1.1\r\n${cabeceras.map(([k, v]) => `${k}: ${v}\r\n`).join('')}\r\n`); trozos.forEach((t) => s.write(Buffer.from(t))); return () => { ya = true; s.destroy(); };
  };
  const noHay = (h, q = 'getaddrinfo') => Object.assign(new Error(`${q} ENOTFOUND ${h}`), { errno: q === 'getaddrinfo' ? -3008 : undefined, code: 'ENOTFOUND', syscall: q, hostname: h });
  const lookup = (h, o = {}) => bucle.retiene(new Promise((si, no) => bucle.es(() => { const d = net.isIP(h) ? [{ address: h, family: net.isIP(h) }] : h === 'localhost' ? [{ address: '::1', family: 6 }, { address: '127.0.0.1', family: 4 }] : []; const f = typeof o === 'number' ? o : o.family; const r = d.filter((x) => !f || x.family === f); r.length ? si(o.all ? r : r[0]) : no(noHay(h)); })));
  const resolver = (q) => (h) => bucle.retiene(new Promise((_, no) => bucle.es(() => no(noHay(h, q))))); const dnsP = { lookup, resolve4: resolver('queryA'), resolve6: resolver('queryAaaa'), resolve: resolver('queryA'), resolveMx: resolver('queryMx'), resolveTxt: resolver('queryTxt') };
  const dns = { promises: dnsP, lookup: (h, o, cb = o) => { lookup(h, typeof o === 'function' ? {} : o).then((r) => (Array.isArray(r) ? cb(null, r) : cb(null, r.address, r.family)), cb); } };
  return { net, dns, dnsP, sirveTcp, pideTcp, NetServer: Server };
}
