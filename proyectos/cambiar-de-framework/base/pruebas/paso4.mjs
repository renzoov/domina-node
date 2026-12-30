import { existsSync, readFileSync } from 'node:fs';
import { cierto } from './ayuda.mjs';
import { contrato } from './contrato.mjs';
import { conFastify } from './enciende.mjs';
const lee = (f) => { const u = new URL(`../src/${f}`, import.meta.url); return existsSync(u) ? readFileSync(u, 'utf8') : ''; };
export default [
  ['`src/servidor.js` arranca sin Express', () => { cierto(/fastify/i.test(lee('servidor.js')), 'Debe encender la app de Fastify'); for (const f of ['servidor.js', 'fastify.js', 'servicio.js']) cierto(!/express/i.test(lee(f)), `src/${f} todavía nombra a Express`); }],
  ...contrato((usa) => conFastify((v) => usa(v), { viejo: false })),
];
