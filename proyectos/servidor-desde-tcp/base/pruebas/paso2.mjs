import { cierto, igual, trae } from './ayuda.mjs';
async function* parte(b, n) { for (let i = 0; i < b.length; i += n) yield b.subarray(i, i + n); }
const lee = async (texto, n = 1e6) => { const leerPeticiones = await trae('src/mensajes.js', 'leerPeticiones'), r = []; for await (const p of leerPeticiones(parte(Buffer.from(texto), n))) r.push([p.metodo, p.ruta, p.cuerpo.toString()]); return r; };
const POST = (t, ruta = '/') => `POST ${ruta} HTTP/1.1\r\nHost: x\r\nContent-Length: ${Buffer.byteLength(t)}\r\n\r\n${t}`;
export default [
  ['Una petición sin cuerpo', async () => igual(await lee('GET /a HTTP/1.1\r\nHost: x\r\n\r\n'), [['GET', '/a', '']])],
  ['Una con cuerpo: tantos bytes como dice `Content-Length`', async () => igual(await lee(POST('café ☕')), [['POST', '/', 'café ☕']])],
  ['Da igual por dónde la corte la red', async () => { for (const n of [1, 2, 3, 17]) igual(await lee(POST('café ☕'), n), [['POST', '/', 'café ☕']], `En trozos de ${n} bytes debe salir`); }],
  ['Varias seguidas en el mismo trozo', async () => igual(await lee(POST('uno', '/1') + 'GET /2 HTTP/1.1\r\nHost: x\r\n\r\n' + POST('tres', '/3')), [['POST', '/1', 'uno'], ['GET', '/2', ''], ['POST', '/3', 'tres']])],
  ['Entrega la primera sin esperar a que llegue otra', async () => { const leerPeticiones = await trae('src/mensajes.js', 'leerPeticiones'); let sigue = false; async function* origen() { yield Buffer.from('GET /a HTTP/1.1\r\nHost: x\r\n\r\n'); sigue = true; yield Buffer.from('GET /b HTTP/1.1\r\nHost: x\r\n\r\n'); } for await (const p of leerPeticiones(origen())) { igual(p.ruta, '/a'); cierto(!sigue, 'Ha leído de más antes de entregar la primera'); break; } }],
];
