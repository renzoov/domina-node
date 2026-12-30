import { cierto, igual } from './ayuda.mjs';
import { blog, dentro } from './blog.mjs';
import { rellena } from './web.mjs';
const P = '/panel/articulos';
export default [
  ['Con sesión, pero sin el código del formulario: 403', () => blog(async (v, { datos }) => { await dentro(v); for (const [r, c] of [[P, { titulo: 'a', cuerpo: 'b' }], [`${P}/2`, { titulo: 'a', cuerpo: 'b' }], [`${P}/3/publicar`, {}], [`${P}/2/retirar`, {}], [`${P}/2/borrar`, {}]]) igual((await v.envia(r, c)).estado, 403, `POST ${r}`); igual([datos.todos().length, datos.porId(2).titulo, datos.porId(3).publicado], [3, 'Pan en casa', null]); })],
  ['Un código inventado tampoco vale', () => blog(async (v) => { await dentro(v); for (const _csrf of ['x', '0'.repeat(48), 'ñ'.repeat(48)]) igual((await v.envia(`${P}/3/publicar`, { _csrf })).estado, 403); })],
  ['El código de otra sesión no vale', () => blog(async (v, { otro }) => { const w = otro(); await dentro(v); await dentro(w); const suyo = /name="_csrf" value="([^"]+)"/.exec((await w.pide('/panel')).texto)?.[1]; cierto(suyo, 'Los formularios del panel llevan <input type="hidden" name="_csrf" value="…">'); igual((await v.envia(`${P}/3/publicar`, { _csrf: suyo })).estado, 403); })],
  ['Borrar, desde el panel, sí funciona', () => blog(async (v, { datos }) => { await dentro(v); igual((await rellena(v, '/panel', `${P}/2/borrar`)).estado, 303); igual(datos.porId(2), undefined); igual((await v.pide('/articulos/pan-en-casa')).estado, 404); })],
  ['Un enlace no cambia nada: publicar y borrar no responden a GET', () => blog(async (v, { datos }) => { await dentro(v); for (const x of ['3/publicar', '2/borrar']) igual((await v.pide(`${P}/${x}`)).estado, 404); igual([datos.todos().length, datos.porId(3).publicado], [3, null]); })],
];
