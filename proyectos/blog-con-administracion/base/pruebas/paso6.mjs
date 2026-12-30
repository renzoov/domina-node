import { cierto, igual } from './ayuda.mjs';
import { blog, dentro } from './blog.mjs';
import { contiene, noContiene, rellena } from './web.mjs';
const A = '/articulos/pan-en-casa', C = `${A}/comentarios`, buena = { nombre: 'Luis', texto: 'Me salió <b>crudo</b>' };
export default [
  ['Un comentario nuevo da las gracias, y todavía no se ve', () => blog(async (v) => { const r = await rellena(v, A, C, buena); igual([r.estado, r.a?.startsWith(A)], [303, true]); const p = await v.pide(r.a); contiene(p, 'Gracias'); noContiene(p, 'crudo'); })],
  ['Se aprueba desde el panel, y entonces sale, sin ejecutar su HTML', () => blog(async (v) => { await rellena(v, A, C, buena); await dentro(v); contiene(await v.pide('/panel'), 'crudo', 'Pan en casa'); igual((await rellena(v, '/panel', '/panel/comentarios/1/aprobar')).estado, 303); const p = await v.pide(A); contiene(p, 'Luis', '&lt;b&gt;crudo'); noContiene(p, '<b>crudo'); })],
  ['O se borra', () => blog(async (v, { datos }) => { await rellena(v, A, C, buena); await dentro(v); await rellena(v, '/panel', '/panel/comentarios/1/borrar'); igual(datos.pendientes(), []); noContiene(await v.pide(A), 'crudo'); })],
  ['Vacío: 400, y se conserva lo escrito', () => blog(async (v, { datos }) => { const r = await rellena(v, A, C, { nombre: 'Luisa', texto: ' ' }); igual(r.estado, 400); contiene(r, 'value="Luisa"'); igual(datos.pendientes(), []); })],
  ['No se comenta un borrador', () => blog(async (v, { datos }) => { igual((await v.envia('/articulos/secreto-a-medias/comentarios', buena)).estado, 404); igual(datos.pendientes(), []); })],
  ['Aprobar sin sesión o sin código, no', () => blog(async (v, { datos }) => { await rellena(v, A, C, buena); const x = await v.envia('/panel/comentarios/1/aprobar'); cierto([303, 401, 403].includes(x.estado), `Responde ${x.estado}`); await dentro(v); igual((await v.envia('/panel/comentarios/1/aprobar')).estado, 403); igual(datos.pendientes().length, 1); })],
  ['Al sexto comentario en un minuto: 429', () => blog(async (v, { datos }) => { const e = []; for (let i = 0; i < 6; i++) e.push((await v.envia(C, buena)).estado); igual(e, [303, 303, 303, 303, 303, 429]); igual(datos.pendientes().length, 5); })],
];
