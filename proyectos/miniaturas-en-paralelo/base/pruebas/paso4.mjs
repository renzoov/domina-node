import { cierto, igual, lanza, trae } from './ayuda.mjs';
const OBRERO = new URL('../src/obrero-de-prueba.js', import.meta.url), con = async (hilos, usa) => { const Grupo = await trae('src/grupo.js', 'Grupo'), g = new Grupo(OBRERO, hilos); try { return await usa(g); } finally { await g.cerrar(); } };
const corto = (p) => { let r; return Promise.race([p, new Promise((_, no) => { r = setTimeout(() => no(new Error('La promesa se queda esperando para siempre')), 3000); })]).finally(() => clearTimeout(r)); };
export default [
  ['Si un hilo muere, su tarea falla: no se queda esperando', () => con(1, async (g) => { const e = await lanza(() => corto(g.pedir({ muere: true }))); cierto(e && !/para siempre/.test(e.message), e?.message ?? 'Debe rechazarse la promesa'); })],
  ['Y otro ocupa su sitio', () => con(1, async (g) => { await lanza(() => corto(g.pedir({ muere: true }))); igual((await corto(g.pedir({ valor: 'sigo' }))).valor, 'sigo'); })],
  ['Las que esperaban en la cola se hacen igual', () => con(1, async (g) => { const r = await corto(Promise.allSettled([g.pedir({ valor: 1 }), g.pedir({ muere: true }), g.pedir({ valor: 2 }), g.pedir({ valor: 3 })])); igual(r.map((x) => x.status === 'fulfilled' ? x.value.valor : 'falla'), [1, 'falla', 2, 3]); })],
  ['Al cerrar con tareas pendientes, se rechazan', async () => { const Grupo = await trae('src/grupo.js', 'Grupo'), g = new Grupo(OBRERO, 1), todas = Promise.allSettled([g.pedir({ gira: 50 }), g.pedir({ valor: 1 })]); await g.cerrar(); igual((await corto(todas)).map((x) => x.status), ['rejected', 'rejected']); }],
];
