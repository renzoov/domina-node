import { cierto, igual, pausa } from './ayuda.mjs';
import { cierra, con, habla, pedir } from './tcp.mjs';
const eco = async (p) => { if (p.ruta === '/lenta') await pausa(40); return { cuerpo: `[${p.ruta}]` }; };
export default [
  ['La conexión sigue abierta para la siguiente petición', () => con(eco, async (puerto) => { const r = await habla(puerto, [pedir('/1'), pedir('/2')], { entre: 40, ms: 60 }); igual([r.estados, r.cerrada], [[200, 200], false]); })],
  ['Con `Connection: close`, responde y cierra', () => con(eco, async (puerto) => { const r = await habla(puerto, pedir('/1', cierra)); igual([r.estados, r.cerrada], [[200], true]); cierto(/^connection: close\r$/im.test(r.texto), 'La respuesta también debe decir Connection: close'); })],
  ['En HTTP/1.0 se cierra, salvo que pidan `keep-alive`', () => con(eco, async (puerto) => { igual((await habla(puerto, 'GET / HTTP/1.0\r\n\r\n')).cerrada, true); igual((await habla(puerto, 'GET / HTTP/1.0\r\nConnection: keep-alive\r\n\r\n', { ms: 60 })).cerrada, false); })],
  ['Varias de golpe se responden en el mismo orden', () => con(eco, async (puerto) => { const r = await habla(puerto, pedir('/lenta') + pedir('/2') + pedir('/3', cierra)); igual([...r.texto.matchAll(/\[(\/\w+)\]/g)].map((m) => m[1]), ['/lenta', '/2', '/3']); })],
  ['HEAD: las mismas cabeceras, sin cuerpo', () => con(eco, async (puerto) => { const r = await habla(puerto, `HEAD /a HTTP/1.1\r\nHost: x\r\n${cierra}\r\n`); cierto(/^content-length: 4\r$/im.test(r.texto) && r.texto.endsWith('\r\n\r\n'), `Debe llevar Content-Length: 4 y nada detrás. Y llega: ${JSON.stringify(r.texto)}`); })],
];
