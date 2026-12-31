// El mapa del sitio, para los buscadores. Una página de apoyo nueva se añade aquí; `npm run google` avisa si falta alguna.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { lineas } from '../datos/temario';
import { errores } from '../util/fuentes';
import { entrada, publicadas } from '../util/publicadas';
const proyectos = (await getCollection('proyectos')).map((p) => `/proyectos/${p.id}`);
const direcciones = ['/', ...lineas.flatMap((l, i) => (entrada(i) ? [`/${l.slug}`] : [])), ...publicadas.map((l) => l.url), '/proyectos', ...proyectos, '/errores', ...errores.map((e) => `/errores/${e.id}`), '/cual-uso', '/ya-lo-trae', '/chuleta-node', '/chuleta-express', '/fichas', '/novedades', '/glosario', '/autodiagnostico'];
export const GET: APIRoute = ({ site }) => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${direcciones.map((u) => `<url><loc>${new URL(u, site).href}</loc></url>`).join('')}</urlset>`, { headers: { 'content-type': 'application/xml' } });
