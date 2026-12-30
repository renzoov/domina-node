import { cierto, igual, trae } from './ayuda.mjs';
import { cierra, con, habla, pedir } from './tcp.mjs';
const calla = async (f) => { const de = console.error; console.error = () => {}; try { return await f(); } finally { console.error = de; } };
export default [
  ['`escribirRespuesta` da los bytes exactos', async () => { const f = await trae('src/mensajes.js', 'escribirRespuesta'); igual(f({ estado: 201, cabeceras: { 'Content-Type': 'text/plain' }, cuerpo: 'café' }).toString(), 'HTTP/1.1 201 Created\r\nContent-Type: text/plain\r\nContent-Length: 5\r\n\r\ncafé'); }],
  ['Por defecto, 200 y sin cuerpo', async () => { const f = await trae('src/mensajes.js', 'escribirRespuesta'); igual(f({}).toString(), 'HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n'); }],
  ['Una cabecera con un salto dentro no cuela otra', async () => { const f = await trae('src/mensajes.js', 'escribirRespuesta'); let e; try { f({ cabeceras: { Location: '/a\r\nSet-Cookie: robada=1' } }); } catch (x) { e = x; } cierto(e, 'Debe lanzar un error si el valor trae \\r o \\n'); }],
  ['`fetch` se entiende con tu servidor', () => con(async (p) => ({ cabeceras: { 'Content-Type': 'application/json' }, cuerpo: JSON.stringify({ ruta: p.ruta, dice: p.cuerpo.toString() }) }), async (puerto) => { const r = await fetch(`http://127.0.0.1:${puerto}/hola`, { method: 'POST', body: 'ñ' }); igual(await r.json(), { ruta: '/hola', dice: 'ñ' }); })],
  ['Si tu función falla, 500', () => calla(() => con(() => { throw new Error('clave=1234'); }, async (puerto) => { const r = await habla(puerto, pedir('/', cierra)); igual(r.estados, [500]); cierto(!r.texto.includes('1234'), 'Enseña el mensaje del error'); }))],
  ['Una petición mal escrita: 400 y cierra', () => con(() => ({}), async (puerto) => { const r = await habla(puerto, 'HOLA\r\n\r\n'); igual([r.estados, r.cerrada], [[400], true]); })],
  ['Un cliente que se va a medias no tumba el servidor', () => con(() => ({ cuerpo: 'ok' }), async (puerto) => { await habla(puerto, 'GET / HT', { ms: 10 }); igual((await habla(puerto, pedir('/', cierra))).estados, [200]); })],
];
