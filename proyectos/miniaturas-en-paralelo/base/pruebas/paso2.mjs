import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import { cierto, enCarpeta, igual, lanza, trae } from './ayuda.mjs';
import { mide, pon } from './fotos.mjs';
const conHilo = async (usa) => { const w = new Worker(new URL('../src/obrero.js', import.meta.url)); const pide = (t) => new Promise((si, no) => { w.once('message', si); w.once('error', no); w.once('exit', (c) => no(new Error(`El hilo terminó solo, con código ${c}, sin contestar`))); w.postMessage(t); }); try { return await usa(pide); } finally { w.removeAllListeners(); await w.terminate(); } };
export default [
  ['`hacerMiniatura(de, a, ancho)` lee, reduce y guarda', () => enCarpeta(async (d) => { const f = await trae('src/miniatura.js', 'hacerMiniatura'), [n] = pon(d, 1); await f(join(d, n), join(d, 'm.png'), 20); igual(mide(join(d, 'm.png')), [20, 15]); })],
  ['Un archivo que no es una foto lanza un error, y no deja nada a medias', () => enCarpeta(async (d) => { const f = await trae('src/miniatura.js', 'hacerMiniatura'), [n] = pon(d, 1, { rotas: [1] }); cierto(await lanza(() => f(join(d, n), join(d, 'm.png'), 20)), 'Debe lanzar un error'); igual(existsSync(join(d, 'm.png')), false, 'Queda la miniatura'); })],
  ['`src/obrero.js`, en un hilo, hace la que le pidas y contesta `{ bien: true }`', () => enCarpeta((d) => conHilo(async (pide) => { const [n] = pon(d, 1); igual(await pide({ de: join(d, n), a: join(d, 'm.png'), ancho: 20 }), { bien: true }); igual(mide(join(d, 'm.png')), [20, 15]); }))],
  ['Si falla, contesta `{ bien: false, motivo }` y sigue vivo', () => enCarpeta((d) => conHilo(async (pide) => { const [mala, buena] = pon(d, 2, { rotas: [1] }); const r = await pide({ de: join(d, mala), a: join(d, 'm.png'), ancho: 20 }); igual([r.bien, r.motivo], [false, 'No es un PNG']); igual(await pide({ de: join(d, buena), a: join(d, 'm.png'), ancho: 20 }), { bien: true }); }))],
];
