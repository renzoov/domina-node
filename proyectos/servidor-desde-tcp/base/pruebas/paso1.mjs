import { cierto, igual, lanza, trae } from './ayuda.mjs';
const lee = async (t) => (await trae('src/mensajes.js', 'leerCabecera'))(Buffer.from(t, 'latin1'));
const mala = async (t, que) => { const e = await lanza(() => lee(t)); igual(e?.estado, 400, `${que}: debe lanzar un ErrorHttp con estado`); };
export default [
  ['La primera línea: método, ruta y versión', async () => { const p = await lee('GET /notas?orden=fecha HTTP/1.1\r\nHost: localhost:3000'); igual([p.metodo, p.ruta, p.version], ['GET', '/notas?orden=fecha', 'HTTP/1.1']); }],
  ['Las cabeceras, en un `Map`, con el nombre en minúsculas', async () => { const p = await lee('GET / HTTP/1.1\r\nHost: localhost:3000\r\nX-Hora:   10:30  '); cierto(p.cabeceras instanceof Map, 'cabeceras debe ser un Map'); igual([...p.cabeceras], [['host', 'localhost:3000'], ['x-hora', '10:30']]); }],
  ['Una primera línea mal escrita lanza `ErrorHttp` 400', async () => { for (const t of ['HOLA\r\nHost: x', 'GET /\r\nHost: x', 'GET / con espacios HTTP/1.1\r\nHost: x', 'GET / FTP/1.1\r\nHost: x']) await mala(t, JSON.stringify(t.split('\r\n')[0])); }],
  ['Una cabecera sin `:`, o con espacio antes, también', async () => { await mala('GET / HTTP/1.1\r\nHost: x\r\nsin dos puntos', 'Sin dos puntos'); await mala('GET / HTTP/1.1\r\nHost : x', 'Con espacio antes de los dos puntos'); }],
  ['Falta `Host`: en HTTP/1.1 es obligatoria', async () => mala('GET / HTTP/1.1\r\nX: 1', 'Sin Host')],
];
