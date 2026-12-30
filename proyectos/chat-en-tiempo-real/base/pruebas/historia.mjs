// Lo que recibe ponerSalas según hasta dónde has llegado
import { existsSync, readFileSync } from 'node:fs';
import { createClient } from 'redis';
import { enciende } from './redis.mjs';
let r;
export async function opciones() {
  const f = new URL('../src/historial.js', import.meta.url); if (!existsSync(f) || !/crearHistorial/.test(readFileSync(f, 'utf8'))) return {};
  const { crearHistorial } = await import(f), base = { historial: crearHistorial() };
  if (!/redis/.test(readFileSync(new URL('../src/salas.js', import.meta.url), 'utf8'))) return base;
  if (!r) { r = await enciende(); (globalThis.alTerminar ??= []).push(async () => { for (const c of abiertos) c.destroy(); r.apaga(); }); }
  const c = await createClient({ url: r.url }).on('error', () => {}).connect(); abiertos.push(c); await c.flushAll(); return { ...base, redis: c };
}
const abiertos = [];
