import { cierto, igual } from './ayuda.mjs';
import { blog } from './blog.mjs';
import { con, contiene, noContiene } from './web.mjs';
void con;
export default [
  ['La portada enseña lo publicado, primero lo más nuevo', () => blog(async (v) => { const r = await v.pide('/'); igual(r.estado, 200, 'El estado de /'); contiene(r, 'Primer viaje', 'Pan en casa', '/articulos/pan-en-casa'); cierto(r.texto.indexOf('Pan en casa') < r.texto.indexOf('Primer viaje'), '«Pan en casa» es más nuevo: va antes'); })],
  ['Los borradores no salen', () => blog(async (v) => noContiene(await v.pide('/'), 'Secreto a medias'))],
  ['Cada artículo tiene su página, con un `<p>` por párrafo', () => blog(async (v) => { const r = await v.pide('/articulos/primer-viaje'); igual(r.estado, 200); contiene(r, 'Fui al mar.', 'Hacía viento.'); cierto(/<p>\s*Fui al mar\.\s*<\/p>\s*<p>\s*Hacía viento\.\s*<\/p>/.test(r.texto), 'Se espera <p>Fui al mar.</p> y otro <p>Hacía viento.</p>'); })],
  ['Abrir un borrador por su dirección da 404', () => blog(async (v) => { const r = await v.pide('/articulos/secreto-a-medias'); igual(r.estado, 404); noContiene(r, 'Nadie debe leerlo'); })],
  ['Lo que no existe responde 404, con una página', () => blog(async (v) => { const r = await v.pide('/nada'); igual(r.estado, 404); contiene(r, '<h1'); })],
  ['Un título con etiquetas HTML se lee, no se ejecuta', () => blog(async (v, { datos }) => { const a = datos.guardar({ titulo: '<script>x()</script>', cuerpo: '<img src=x onerror=y()>' }); datos.publicar(a.id); for (const r of [await v.pide('/'), await v.pide(`/articulos/${a.slug}`)]) { noContiene(r, '<script>x()', '<img src=x'); contiene(r, '&lt;script&gt;'); } }, false)],
];
