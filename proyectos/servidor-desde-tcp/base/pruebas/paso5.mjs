import { igual } from './ayuda.mjs';
import { cierra, con, habla, pedir } from './tcp.mjs';
const O = { maxCabecera: 1000, maxCuerpo: 2000, espera: 120 }, ok = () => ({ cuerpo: 'ok' });
const POST = (mas, cuerpo = '') => `POST / HTTP/1.1\r\nHost: x\r\n${mas}\r\n${cuerpo}`;
const da = async (envia, estados) => con(ok, async (puerto) => { const r = await habla(puerto, envia); igual([r.estados, r.cerrada], [estados, true], 'Estados, y si cerró. Debe salir'); }, O);
export default [
  ['Una cabecera que no acaba nunca: 431', () => da(`GET / HTTP/1.1\r\nX: ${'a'.repeat(3000)}`, [431])],
  ['Un cuerpo que se anuncia enorme: 413, sin leerlo', () => da(POST('Content-Length: 999999\r\n'), [413])],
  ['Un `Content-Length` que no es un número: 400', async () => { for (const n of ['-5', '1e3', '0x10', 'abc', '']) await da(POST(`Content-Length: ${n}\r\n`), [400]); }],
  ['Dos `Content-Length` distintos: 400', () => da(POST('Content-Length: 3\r\nContent-Length: 30\r\n', 'abc'), [400])],
  ['`Transfer-Encoding`, que no sabes leer: 501', () => da(POST('Transfer-Encoding: chunked\r\n', '0\r\n\r\n'), [501])],
  ['Quien empieza y no termina: 408', () => da('GET / HTTP/1.1\r\nHo', [408])],
  ['Quien no dice nada: se cierra sin más', () => con(ok, async (puerto) => { const r = await habla(puerto, pedir('/')); igual([r.estados, r.cerrada], [[200], true]); }, O)],
  ['Y las peticiones normales siguen bien', () => con(ok, async (puerto) => igual((await habla(puerto, POST(`Content-Length: 3\r\n${cierra}`, 'abc'))).estados, [200]), O)],
];
