// Lo que usan las comprobaciones. No hace falta tocarlo.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isDeepStrictEqual, inspect } from 'node:util';
const ver = (x) => (typeof x === 'string' ? JSON.stringify(x) : inspect(x, { depth: 6, breakLength: 90 }));
export const igual = (sale, espera, que = 'Debe salir') => { if (!isDeepStrictEqual(sale, espera)) throw new Error(`${que}: ${ver(espera)}\nY sale: ${ver(sale)}`); };
export const cierto = (si, mensaje) => { if (!si) throw new Error(mensaje); };
/** Trae algo de tu código, y avisa si aún no lo exportas. */
export async function trae(archivo, nombre) { const m = await import(new URL(`../${archivo}`, import.meta.url)); cierto(m[nombre] !== undefined, `${archivo} todavía no exporta «${nombre}»`); return m[nombre]; }
/** El error que lanza una función, o null. */
export const lanza = async (f) => { try { await f(); return null; } catch (e) { return e; } };
/** Ejecuta un programa de Node y espera a que acabe. */
export function corre(args, opciones = {}) { const r = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 20_000, ...opciones, env: { ...process.env, NO_COLOR: '1', NODE_NO_WARNINGS: '1', ...opciones.env } }); return { codigo: r.status, sale: (r.stdout ?? '').replaceAll('\r', '').trim(), error: (r.stderr ?? '').replaceAll('\r', '').trim() }; }
/** Una carpeta vacía, que se borra al terminar. */
export async function enCarpeta(f) { const d = mkdtempSync(join(tmpdir(), 'domina-')); try { return await f(d); } finally { rmSync(d, { recursive: true, force: true, maxRetries: 5 }); } }
export const pausa = (ms) => new Promise((listo) => setTimeout(listo, ms));
/** Abre un servidor en un puerto al azar entre 30000 y 49999, y dice cuál. Con el 0, el sistema puede dar uno que `fetch` tiene prohibido. */
export async function abre(s) { for (;;) { try { await new Promise((si, no) => { s.once('error', no); s.listen(30_000 + Math.floor(Math.random() * 20_000), '127.0.0.1', () => { s.off('error', no); si(); }); }); return s.address().port; } catch (e) { if (!['EADDRINUSE', 'EACCES'].includes(e.code)) throw e; } } }
