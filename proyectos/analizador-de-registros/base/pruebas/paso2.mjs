import { cierto, igual, trae } from './ayuda.mjs';
/** Un texto, en trozos de n bytes: como llega de un disco o de la red */
export async function* trozos(texto, n) { const b = Buffer.from(texto); for (let i = 0; i < b.length; i += n) yield b.subarray(i, i + n); }
const saca = async (texto, n) => { const lineas = await trae('src/registro.js', 'lineas'), r = []; for await (const l of lineas(trozos(texto, n))) r.push(l); return r; };
export default [
  ['Junta las líneas aunque lleguen cortadas', async () => { for (const n of [1, 3, 7, 100]) igual(await saca('uno\ndos\ntres\n', n), ['uno', 'dos', 'tres'], `En trozos de ${n} bytes debe salir`); }],
  ['La última línea vale aunque no acabe en salto', async () => igual(await saca('uno\ndos', 2), ['uno', 'dos'])],
  ['Las tildes y los emoji no se rompen', async () => { for (const n of [1, 2, 3]) igual(await saca('café ☕\nñandú 🚆\n', n), ['café ☕', 'ñandú 🚆'], `En trozos de ${n} bytes debe salir`); }],
  ['Los saltos de Windows también valen', async () => igual(await saca('uno\r\ndos\r\n', 4), ['uno', 'dos'])],
  ['Va dando líneas mientras lee, sin esperar al final', async () => { const lineas = await trae('src/registro.js', 'lineas'); let leidos = 0; async function* origen() { for (let i = 0; i < 1000; i++) { leidos++; yield Buffer.from(`línea ${i}\n`); } } for await (const l of lineas(origen())) { igual(l, 'línea 0'); break; } cierto(leidos < 10, `Había leído ${leidos} trozos antes de dar la primera línea`); }],
];
