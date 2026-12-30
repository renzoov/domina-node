import { cierto, igual, lanza, trae } from './ayuda.mjs';
import { L, con } from './contrato.mjs';
const lee = async (a) => { const l = []; for await (const p of a.todos()) l.push(p); return l.sort((x, y) => (x.id < y.id ? -1 : 1)); };
const viaje = (de, a) => [`De ${de} a ${a}: llega todo, igual`, () => con(de, (x, reloj) => con(a, async (y) => {
  const mudar = await trae('src/mudar.js', 'mudar'); for (let i = 0; i < 6; i++) { reloj.t += 1000; await x.pedir({ cliente: 'ana', lineas: L({ taza: 1, libreta: 2 }) }); } const p = await x.pedir({ cliente: 'luis', lineas: L({ lampara: 1 }) });
  igual((await mudar(x, y)).pedidos, 7); igual(await lee(y), await lee(x)); igual(await y.productos(), await x.productos());
  await x.cancelar(p.id); await mudar(x, y); igual((await y.pedido(p.id)).estado, 'cancelado', 'Al repetir, lo que cambió se pone al día. El estado'); igual((await lee(y)).length, 7, 'Al repetir no se duplica. Pedidos'); igual(await y.productos(), await x.productos());
}, { vacio: true }))];
export default [
  viaje('PostgreSQL', 'MongoDB'), viaje('MongoDB', 'PostgreSQL'),
  ['Si se corta a la mitad, se empieza otra vez y acaba bien', () => con('PostgreSQL', (x) => con('MongoDB', async (y) => { const mudar = await trae('src/mudar.js', 'mudar'); for (let i = 0; i < 5; i++) await x.pedir({ cliente: 'ana', lineas: L({ taza: 1 }) }); let n = 0; cierto(await lanza(() => mudar(x, { ...y, guarda: async (p) => { if (++n === 3) throw new Error('se fue la luz'); return y.guarda(p); } })), 'mudar() se ha tragado un error'); await mudar(x, y); igual(await lee(y), await lee(x)); }, { vacio: true }))],
  ['Doscientos cincuenta pedidos: ninguno se queda por el camino', () => con('MongoDB', (x) => con('PostgreSQL', async (y) => { const mudar = await trae('src/mudar.js', 'mudar'), uno = { cliente: 'ana', cuando: '2026-03-09T12:00:00.000Z', total: 890, estado: 'hecho', lineas: [{ producto: 'taza', nombre: 'Taza', precio: 890, cantidad: 1 }] }; await Promise.all(Array.from({ length: 250 }, (_, i) => x.guarda({ id: `p${String(i).padStart(3, '0')}`, ...uno }))); igual((await mudar(x, y)).pedidos, 250); igual((await lee(y)).length, 250); }, { vacio: true }))],
];
