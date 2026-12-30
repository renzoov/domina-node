import net from 'node:net';
import { cierto, igual, pausa } from './ayuda.mjs';
import { hasta, mano } from './conecta.mjs';
/** Hace el saludo y después no contesta a nada: como un móvil que perdió la señal */
const mudo = (p) => new Promise((listo) => { const c = net.connect(p, '127.0.0.1', () => c.write('GET /ws?nombre=Mudo&sala=casa HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n')); c.on('error', () => {}); c.once('data', () => { c.resume(); listo(c); }); });
export default [
  ['A quien deja de contestar se le echa, y los demás lo saben', () => mano(async (entra, p) => { const a = await entra('Ana'), c = await mudo(p); await hasta(() => a.gente()?.includes('Mudo'), 'no aparece'); await hasta(() => c.closed || c.destroyed, 'sigue conectado: pregúntale con ping() y, si no contesta, terminate()'); await hasta(() => !a.gente().includes('Mudo'), 'sigue en la lista'); }, { cada: 60 })],
  ['Quien contesta, se queda', () => mano(async (entra) => { const a = await entra('Ana'); await pausa(400); igual(a.cerro, null); a.di('sigo aquí'); await hasta(() => a.textos().length, 'no llega'); }, { cada: 40 })],
  ['Un mensaje enorme corta la conexión, sin leerlo entero', () => mano(async (entra) => { const a = await entra(), b = await entra('Luis'); a.di('x'.repeat(200_000)); await hasta(() => a.cerro, 'sigue abierta'); igual(a.cerro.codigo, 1009, 'El código de cierre'); b.di('todo bien'); await hasta(() => b.textos().length, 'el servidor no sigue en pie'); })],
  ['Quien no para de escribir, fuera: código 1008', () => mano(async (entra) => { const a = await entra(), b = await entra('Luis'); for (let i = 0; i < 40; i++) a.di(`${i}`); await hasta(() => a.cerro, 'sigue conectado'); igual(a.cerro.codigo, 1008); cierto(b.textos().length <= 10, `Se han repartido ${b.textos().length}, y el límite son 10 cada 5 segundos`); })],
  ['Al cerrar el servidor no queda ningún reloj', () => mano(async (entra, p, s) => { const suyo = globalThis.clearInterval; let n = 0; globalThis.clearInterval = (x) => { n++; return suyo(x); }; try { s.close(); s.closeAllConnections(); s.emit('close'); await pausa(20); } finally { globalThis.clearInterval = suyo; } cierto(n > 0, 'Para el setInterval cuando se cierre el servidor: clearInterval'); })],
];
