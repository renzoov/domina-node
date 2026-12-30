import { readdirSync } from 'node:fs';
import { cierto, igual } from './ayuda.mjs';
import { blog, dentro } from './blog.mjs';
import { contiene, noContiene, rellena } from './web.mjs';
const P = '/panel/articulos', PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(50)]);
const foto = (bytes, nombre, type = 'image/png') => ({ imagen: new File([bytes], nombre, { type }) });
export default [
  ['Las etiquetas se escriben con comas, y se limpian', () => blog(async (v, { datos }) => { await dentro(v); await rellena(v, `${P}/2`, `${P}/2`, { titulo: 'Pan', cuerpo: 'x', etiquetas: ' Cocina, pan,,cocina ' }); igual(datos.porId(2).etiquetas, ['cocina', 'pan']); contiene(await v.pide(`${P}/2`), 'cocina, pan'); })],
  ['Cada etiqueta tiene su página', () => blog(async (v, { datos }) => { datos.guardar({ id: 2, titulo: 'Pan en casa', cuerpo: 'x', etiquetas: ['sin prisa'] }); datos.guardar({ id: 3, titulo: 'Secreto a medias', cuerpo: 'x', etiquetas: ['sin prisa'] }); contiene(await v.pide('/articulos/pan-en-casa'), '/etiquetas/sin%20prisa'); const r = await v.pide('/etiquetas/sin%20prisa'); contiene(r, 'Pan en casa'); noContiene(r, 'Primer viaje', 'Secreto a medias'); })],
  ['Se sube una imagen y sale en el artículo', () => blog(async (v, { datos }) => { await dentro(v); const r = await rellena(v, `${P}/2`, `${P}/2/imagen`, foto(PNG, 'pan.png')); igual(r.estado, 303); const { imagen } = datos.porId(2); contiene(await v.pide('/articulos/pan-en-casa'), `/subidas/${imagen}`); const i = await v.pide(`/subidas/${imagen}`); igual([i.estado, i.cabeceras.get('content-type')], [200, 'image/png']); })],
  ['El nombre del archivo lo pones tú, no quien lo sube', () => blog(async (v, { subidas }) => { await dentro(v); await rellena(v, `${P}/2`, `${P}/2/imagen`, foto(PNG, 'mi foto.png')); const hay = readdirSync(subidas); igual(hay.length, 1, 'Archivos guardados'); cierto(!hay[0].includes('mi foto'), `Se guardó como ${hay[0]}`); })],
  ['Un archivo que solo dice ser una imagen: 415', () => blog(async (v, { subidas }) => { await dentro(v); igual((await rellena(v, `${P}/2`, `${P}/2/imagen`, foto('<script>x()</script>', 'foto.png'))).estado, 415); igual(readdirSync(subidas), []); })],
  ['Más de 1 MB: 413', () => blog(async (v) => { await dentro(v); igual((await rellena(v, `${P}/2`, `${P}/2/imagen`, foto(Buffer.concat([PNG, Buffer.alloc(1024 ** 2)]), 'enorme.png'))).estado, 413); })],
  ['Y esa subida también pide el código', () => blog(async (v, { subidas }) => { await dentro(v); const body = new FormData(); body.append('imagen', new File([PNG], 'a.png', { type: 'image/png' })); igual((await v.pide(`${P}/2/imagen`, { method: 'POST', body })).estado, 403); igual(readdirSync(subidas), []); })],
];
