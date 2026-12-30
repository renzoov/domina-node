import { cierto, corre, igual, trae } from './ayuda.mjs';
const OBRERO = new URL('../src/obrero-de-prueba.js', import.meta.url), con = async (hilos, usa) => { const Grupo = await trae('src/grupo.js', 'Grupo'), g = new Grupo(OBRERO, hilos); try { return await usa(g); } finally { await g.cerrar(); } };
export default [
  ['`pedir(tarea)` da una promesa con lo que contesta el hilo', () => con(2, async (g) => { const r = await g.pedir({ valor: 7 }); igual([r.bien, r.valor], [true, 7]); })],
  ['Cada promesa recibe su respuesta, aunque acaben en otro orden', () => con(3, async (g) => igual((await Promise.all([60, 5, 30, 1, 10].map((gira, i) => g.pedir({ gira, valor: i })))).map((r) => r.valor), [0, 1, 2, 3, 4]))],
  ['Usa todos los hilos, y ni uno más', () => con(3, async (g) => igual(new Set((await Promise.all(Array.from({ length: 12 }, () => g.pedir({ gira: 15 })))).map((r) => r.hilo)).size, 3, 'Hilos distintos'))],
  ['Mientras trabajan, el hilo principal sigue libre', () => con(2, async (g) => { let latidos = 0; const reloj = setInterval(() => { latidos++; }, 5); await Promise.all([g.pedir({ gira: 150 }), g.pedir({ gira: 150 })]); clearInterval(reloj); cierto(latidos >= 5, `El reloj principal solo ha sonado ${latidos} veces en 150 ms`); })],
  ['Al cerrar, el programa puede terminar', () => { const r = corre(['pruebas/cierra-grupo.mjs'], { timeout: 6000 }); igual([r.codigo, r.sale], [0, 'fin']); }],
];
