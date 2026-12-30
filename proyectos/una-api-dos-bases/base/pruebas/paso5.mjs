import { igual, trae } from './ayuda.mjs';
import { L, con, cumple } from './contrato.mjs';
import { con as visita } from './web.mjs';
export default [
  ...cumple('ventas', 'PostgreSQL', 'MongoDB'),
  ...['PostgreSQL', 'MongoDB'].map((b) => [`${b}: por HTTP, de un día a otro sin incluir el último`, () => con(b, async (a) => visita((await trae('src/app.js', 'crearApp'))({ almacen: a }), async (v) => { await a.pedir({ cliente: 'ana', lineas: L({ taza: 2 }) }); igual((await v.pide('/ventas?desde=2026-03-09&hasta=2026-03-10')).json, [{ producto: 'taza', unidades: 2, total: 1780 }]); igual((await v.pide('/ventas?desde=2026-03-08&hasta=2026-03-09')).json, []); for (const q of ['', '?desde=2026-03-09', '?desde=ayer&hasta=hoy']) igual((await v.pide(`/ventas${q}`)).estado, 400, `/ventas${q}`); }))]),
];
