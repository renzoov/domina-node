import { cierto, igual, trae } from './ayuda.mjs';
import { almacen, codigo } from './dos.mjs';
export default [
  ['El contrato tiene `Ver` y sus mensajes', async () => { const { Almacen } = await import('../src/contrato.js').catch((e) => { throw new Error(`src/contrato.js: ${e.message}`); }); cierto(Almacen?.service?.Ver, 'Falta «rpc Ver» en el servicio Almacen, o src/contrato.js no exporta Almacen'); igual(Almacen.service.Ver.requestStream || Almacen.service.Ver.responseStream, false); }],
  ['El cliente pregunta y el almacén contesta', () => almacen(async (c) => { const { producto, hay } = await c.ver('taza'); igual({ producto, hay }, { producto: 'taza', hay: 8 }); })],
  ['Cero también es una respuesta', () => almacen(async (c) => igual((await c.ver('x')).hay, 0), { existencias: { x: 0 } })],
  ['Lo que no existe: `NOT_FOUND`', () => almacen(async (c) => igual(await codigo(c.ver('nave')), 'NOT_FOUND'))],
  ['Si el almacén no contesta, el cliente no espera para siempre', async () => { const net = await import('node:net'), { abre } = await import('./ayuda.mjs'), s = net.createServer(() => {}), p = await abre(s), c = (await trae('src/cliente.js', 'crearCliente'))(`127.0.0.1:${p}`, { ms: 200 }), t = performance.now(), r = await codigo(c.ver('taza')); c.cerrar(); s.close(); cierto(['DEADLINE_EXCEEDED', 'UNAVAILABLE'].includes(r), `Se esperaba DEADLINE_EXCEEDED, y sale ${r}`); cierto(performance.now() - t < 1500, 'Tarda demasiado: usa ms como límite'); }],
];
