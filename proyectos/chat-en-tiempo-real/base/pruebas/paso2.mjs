import { igual } from './ayuda.mjs';
import { hasta, mano } from './conecta.mjs';
const son = (p, ...n) => hasta(() => JSON.stringify(p.gente()) === JSON.stringify(n), `en línea debería ser ${n.join(', ')}, y es ${p.gente()}`);
export default [
  ['Cada mensaje dice de quién es', () => mano(async (entra) => { const a = await entra('Ana'), b = await entra('Luis'); a.di('hola'); await hasta(() => b.textos().length, 'no llega'); igual(b.llega.find((m) => m.tipo === 'mensaje'), { tipo: 'mensaje', de: 'Ana', texto: 'hola' }); })],
  ['Nadie puede hacerse pasar por otra persona', () => mano(async (entra) => { const a = await entra('Ana'); a.w.send(JSON.stringify({ tipo: 'mensaje', de: 'Eva', texto: 'soy Eva' })); await hasta(() => a.textos().length, 'no llega'); igual(a.llega.find((m) => m.tipo === 'mensaje').de, 'Ana'); })],
  ['Solo se oye lo de tu sala', () => mano(async (entra) => { const a = await entra('Ana', 'casa'), b = await entra('Luis', 'trabajo'), c = await entra('Eva', 'casa'); a.di('cena a las 9'); await hasta(() => c.textos().length, 'no llega a la misma sala'); igual(b.textos(), []); })],
  ['Se sabe quién está, y se actualiza al entrar y al salir', () => mano(async (entra) => { const a = await entra('Ana'); await son(a, 'Ana'); const b = await entra('Luis'); await son(a, 'Ana', 'Luis'); await son(b, 'Ana', 'Luis'); b.w.close(); await son(a, 'Ana'); })],
  ['Con dos pestañas, sales una vez; al cerrar una, sigues', () => mano(async (entra) => { const a = await entra('Ana'), b1 = await entra('Luis'); await entra('Luis'); await son(a, 'Ana', 'Luis'); b1.w.close(); const antes = a.llega.length; await hasta(() => a.llega.length > antes, 'no avisa'); await son(a, 'Ana', 'Luis'); })],
  ['Sin nombre o con una sala rara, no se entra', () => mano(async (entra) => { for (const [n, s] of [['', 'casa'], ['  ', 'casa'], ['x'.repeat(31), 'casa'], ['Ana', ''], ['Ana', '../x']]) { const e = await entra(n, s).then(() => 'entró', () => 'no'); igual(e, 'no', `nombre «${n.slice(0, 10)}», sala «${s}»: ${e}. Debe ser`); } })],
];
