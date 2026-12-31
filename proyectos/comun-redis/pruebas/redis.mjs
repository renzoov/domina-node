// Un Redis pequeño, para practicar sin instalar nada. Entiende las órdenes de este proyecto y olvida todo al cerrarse.
// Con uno de verdad: pon su dirección en REDIS_URL antes de «npm start».
import net from 'node:net';
import { abre } from './ayuda.mjs';
import { creaRedis } from './redis-mini.mjs';
// noDelay: sin él, Linux retiene las respuestas cortas unos 40 ms para juntarlas
export async function enciende() {
  const r = creaRedis(), abiertas = new Set(), s = net.createServer({ noDelay: true }, (x) => { abiertas.add(x); x.on('close', () => abiertas.delete(x)).on('error', () => {}); r.atiende(x); });
  await abre(s);
  return { url: `redis://127.0.0.1:${s.address().port}`, apaga: () => { for (const x of abiertas) x.destroy(); s.close(); }, corta: () => { for (const x of abiertas) x.destroy(); } };
}
/** Un Redis vacío para una comprobación. */
export async function conRedis(usa) { const r = await enciende(); try { return await usa(r); } finally { r.apaga(); } }
