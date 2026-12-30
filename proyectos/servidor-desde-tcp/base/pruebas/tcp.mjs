// Habla con tu servidor byte a byte, como un cliente muy básico.
import net from 'node:net';
import { abre, cierto, pausa, trae } from './ayuda.mjs';
export async function con(atiende, usa, opciones) {
  const crearServidor = await trae('src/servidor.js', 'crearServidor'), s = crearServidor(atiende, opciones), vivas = new Set();
  cierto(s instanceof net.Server, 'crearServidor debe devolver el net.Server, sin escuchar todavía');
  s.on('connection', (c) => { vivas.add(c); c.on('close', () => vivas.delete(c)); });
  await abre(s);
  try { return await usa(s.address().port); } finally { for (const c of vivas) c.destroy(); s.close(); }
}
/** Envía los trozos y junta lo que llegue hasta que el servidor cierre, o hasta que pasen `ms`. */
export async function habla(puerto, trozos, { ms = 400, entre = 5 } = {}) {
  const c = net.connect(puerto, '127.0.0.1'), llega = []; let cerrada = false; c.on('data', (x) => llega.push(x)); c.on('error', () => {}); c.on('close', () => { cerrada = true; });
  const fin = new Promise((r) => c.on('close', r)); c.setNoDelay(true);
  for (const t of [trozos].flat()) { c.write(t); await pausa(entre); }
  await Promise.race([fin, pausa(ms)]); const texto = Buffer.concat(llega).toString('utf8'); c.destroy(); return { texto, cerrada, estados: [...texto.matchAll(/HTTP\/1\.1 (\d{3}) /g)].map((m) => Number(m[1])) };
}
export const pedir = (ruta, mas = '') => `GET ${ruta} HTTP/1.1\r\nHost: x\r\n${mas}\r\n`;
export const cierra = 'Connection: close\r\n';
