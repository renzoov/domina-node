import { cierto, igual, pausa } from './ayuda.mjs';
import { hasta, mano } from './conecta.mjs';
export default [
  ['Lo que escribe una persona les llega a todas', () => mano(async (entra) => { const a = await entra('ana'), b = await entra('luis'); a.di('hola'); await hasta(() => b.textos().length && a.textos().length, 'no llega el mensaje'); igual([a.textos(), b.textos()], [['hola'], ['hola']]); })],
  ['En orden, y sin espacios de sobra', () => mano(async (entra) => { const a = await entra(), b = await entra('luis'); for (const x of ['uno', ' dos ', 'tres']) a.di(x); await hasta(() => b.textos().length === 3, 'faltan mensajes'); igual(b.textos(), ['uno', 'dos', 'tres']); })],
  ['Lo que no se entiende no se reparte, y avisa a quien lo envió', () => mano(async (entra) => { const a = await entra(), b = await entra('luis'), malos = ['hola', '{"tipo":"mensaje"}', '{"tipo":"mensaje","texto":"  "}', '{"tipo":"mensaje","texto":7}', '{"tipo":"otro","texto":"x"}', 'null']; for (const x of malos) a.w.send(x); await hasta(() => a.llega.filter((m) => m.tipo === 'error').length === malos.length, `se esperaban ${malos.length} avisos { tipo: 'error' }`); igual(b.textos(), []); })],
  ['Y un mensaje de más de 1000 letras tampoco', () => mano(async (entra) => { const a = await entra(); a.di('x'.repeat(1001)); await hasta(() => a.llega.some((m) => m.tipo === 'error'), 'no avisa'); a.di('x'.repeat(1000)); await hasta(() => a.textos().length === 1, 'el de 1000 sí vale'); })],
  ['Que alguien se vaya no rompe nada', () => mano(async (entra) => { const a = await entra(), b = await entra('luis'), c = await entra('eva'); b.w.close(); await pausa(30); a.di('¿seguís?'); await hasta(() => c.textos().length, 'no llega a los demás'); cierto(!b.textos().length); })],
];
