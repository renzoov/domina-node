import http from 'node:http';
import { abre, cierto, pausa, trae } from './ayuda.mjs';
export const hasta = async (f, que) => { for (let i = 0; i < 300; i++) { const x = f(); if (x) return x; await pausa(10); } throw new Error(`Tras 3 segundos: ${que}`); };
/** Un servidor con el chat a mano. `entra` conecta a alguien y guarda lo que recibe */
export async function mano(usa, opciones) {
  const ponerChat = await trae('src/chat-ws.js', 'ponerChat'), s = http.createServer((q, r) => r.end('web')); ponerChat(s, opciones); const p = await abre(s), abiertos = [];
  const entra = async (nombre = 'ana', sala = 'casa') => { const w = new WebSocket(`ws://127.0.0.1:${p}/ws?${new URLSearchParams({ nombre, sala })}`), llega = []; abiertos.push(w); w.onmessage = (e) => llega.push(JSON.parse(e.data)); await new Promise((si, no) => { w.onopen = si; w.onerror = () => no(new Error('El servidor no acepta el WebSocket en /ws')); }); const yo = { w, llega, cerro: null, di: (texto) => w.send(JSON.stringify({ tipo: 'mensaje', texto })), textos: () => llega.filter((m) => m.tipo === 'mensaje').map((m) => m.texto), gente: () => llega.findLast((m) => m.tipo === 'gente')?.nombres }; w.onclose = (e) => { yo.cerro = { codigo: e.code, razon: e.reason }; }; return yo; };
  try { return await usa(entra, p, s); } finally { for (const w of abiertos) w.close(); s.close(); s.closeAllConnections(); await pausa(20); }
}
/** Un servidor con Socket.IO */
export async function salas(usa, opciones = {}) {
  const [ponerSalas, { io }] = await Promise.all([trae('src/salas.js', 'ponerSalas'), import('socket.io-client')]), s = http.createServer(), srv = await ponerSalas(s, opciones), p = await abre(s), abiertos = [];
  const entra = async (nombre = 'ana', sala = 'casa', { nuevo = true, desde } = {}) => { const c = io(`http://127.0.0.1:${p}`, { auth: { nombre }, forceNew: true, transports: ['websocket'], reconnection: false }), llega = []; abiertos.push(c); c.onAny((e, d) => llega.push([e, d])); await new Promise((si, no) => { c.on('connect', si); c.on('connect_error', no); }); const pide = (e, ...a) => c.timeout(3000).emitWithAck(e, ...a).catch(() => { throw new Error(`El servidor no confirma «${e}»`); }); const yo = { c, llega, pide, de: (e) => llega.filter((x) => x[0] === e).map((x) => x[1]) }; if (sala) yo.entrada = await pide('entra', nuevo ? { sala, ...(desde !== undefined && { desde }) } : sala); return yo; };
  try { return await usa(entra, srv); } finally { for (const c of abiertos) c.disconnect(); await pausa(20); await srv?.close?.(); s.close(); }
}
void cierto;
