import { cierto, igual } from './ayuda.mjs';
import { blog, dentro } from './blog.mjs';
import { contiene, noContiene, rellena } from './web.mjs';
const N = '/panel/articulos/nuevo', P = '/panel/articulos';
export default [
  ['Escribir uno crea un borrador y te lleva a editarlo', () => blog(async (v) => { await dentro(v); const r = await rellena(v, N, P, { titulo: 'Sopa de ajo', cuerpo: 'Pan duro.' }); igual([r.estado, r.a], [303, '/panel/articulos/4']); contiene(await v.pide('/panel'), 'Sopa de ajo'); noContiene(await v.pide('/'), 'Sopa de ajo'); })],
  ['Sin título o sin texto: 400, y no se pierde lo escrito', () => blog(async (v, { datos }) => { await dentro(v); const r = await rellena(v, N, P, { titulo: '  ', cuerpo: 'Media hora escribiendo' }); igual(r.estado, 400); contiene(r, 'Media hora escribiendo', 'Escribe un título'); igual(datos.todos().length, 3, 'Artículos guardados'); })],
  ['Editar trae lo que había, y lo cambia', () => blog(async (v, { datos }) => { await dentro(v); contiene(await v.pide(`${P}/2`), 'Pan en casa', 'Harina, agua y sal.'); const r = await rellena(v, `${P}/2`, `${P}/2`, { titulo: 'Pan rápido', cuerpo: 'Sin amasar.' }); igual(r.estado, 303); igual([datos.porId(2).titulo, datos.porId(2).slug], ['Pan rápido', 'pan-en-casa'], 'Cambia el título y no la dirección'); })],
  ['Publicar y retirar', () => blog(async (v) => { await dentro(v); igual((await rellena(v, '/panel', `${P}/3/publicar`)).estado, 303); contiene(await v.pide('/'), 'Secreto a medias'); await rellena(v, '/panel', `${P}/3/retirar`); noContiene(await v.pide('/'), 'Secreto a medias'); })],
  ['Sin sesión no se escribe nada', () => blog(async (v, { datos }) => { for (const r of [P, `${P}/2`, `${P}/3/publicar`]) { const x = await v.envia(r, { titulo: 'Intruso', cuerpo: 'hola' }); cierto([303, 401, 403].includes(x.estado), `POST ${r} responde ${x.estado}`); } igual([datos.todos().length, datos.porId(2).titulo, datos.porId(3).publicado], [3, 'Pan en casa', null]); })],
  ['Un artículo que no existe: 404', () => blog(async (v) => { await dentro(v); igual((await v.pide(`${P}/99`)).estado, 404); igual((await v.pide(`${P}/hola`)).estado, 404); })],
];
