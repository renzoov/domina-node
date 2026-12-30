import { readFileSync } from 'node:fs';
import { cierto, igual, lanza, trae } from './ayuda.mjs';
import { contrato } from './contrato.mjs';
import { conExpress } from './enciende.mjs';
const nuevo = async () => (await trae('src/servicio.js', 'crearServicio'))();
export default [
  ['El servicio funciona sin ningún servidor', async () => { const s = await nuevo(); igual(await s.crear({ titulo: ' Regar ' }), { id: 1, titulo: 'Regar', hecha: false }); await s.crear({ titulo: 'Leer', hecha: true }); igual((await s.listar({ hecha: 'true' })).total, 1); igual((await s.cambiar('1', { hecha: true })).hecha, true); igual((await s.ver('1')).hecha, true); await s.borrar('1'); igual((await s.listar({})).total, 1); }],
  ['Sus errores llevan `estado` y `codigo`', async () => { const s = await nuevo(); for (const [f, e] of [[() => s.ver('9'), [404, 'no_existe']], [() => s.borrar('9'), [404, 'no_existe']], [() => s.crear({}), [400, 'datos_incorrectos']], [() => s.listar({ pagina: '0' }), [400, 'datos_incorrectos']]]) { const x = await lanza(f); igual([x?.estado, x?.codigo], e); } }],
  ['Y no conoce a Express', () => { const t = readFileSync(new URL('../src/servicio.js', import.meta.url), 'utf8'); cierto(!/from 'express'|\bres\.|\breq\./.test(t), 'src/servicio.js no debe usar express, req ni res'); }],
  ['La app de Express usa el servicio que recibe', () => conExpress(async (v, servicio) => { await servicio.crear({ titulo: 'desde fuera' }); igual((await v.pide('/tareas/1')).json?.titulo, 'desde fuera'); })],
  ...contrato(conExpress),
];
