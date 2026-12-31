import { cierto, igual, trae } from './ayuda.mjs';
import { contiene, noContiene } from './web.mjs';
import { texto, tienda } from './tienda.mjs';
export default [
  ['`euros(1250)` es «12,50 €»', async () => { const euros = await trae('src/euros.js', 'euros'); igual([1250, 5, 0, 490000].map((n) => euros(n).replaceAll('\u00a0', ' ')), ['12,50 €', '0,05 €', '0,00 €', '4900,00 €']); }],
  ['La portada enseña los productos, con su precio y su enlace', () => tienda(async (v) => { const r = await v.pide('/'); igual(r.estado, 200); contiene(texto(r), 'Taza de barro', '12,50 €', 'href="/productos/taza"', 'Paraguas rojo'); })],
  ['Lo que no queda, dice «Agotado»', () => tienda(async (v) => { igual((await v.pide('/')).texto.match(/Agotado/g)?.length, 1, 'Veces que sale en la portada'); contiene(await v.pide('/productos/paraguas'), 'Agotado'); noContiene(await v.pide('/productos/taza'), 'Agotado'); })],
  ['Cada producto tiene su página, con su título', () => tienda(async (v) => { const r = await v.pide('/productos/lampara'); contiene(r, 'Luz cálida'); cierto(/<title>\s*Lámpara de mesa\s*<\/title>/.test(r.texto), 'Se espera <title>Lámpara de mesa</title>'); })],
  ['Un producto que no existe: 404', () => tienda(async (v) => igual((await v.pide('/productos/nave')).estado, 404))],
  ['Un nombre con HTML no se ejecuta', () => tienda(async (v, { db }) => { db.prepare("UPDATE productos SET nombre = '<b>x</b>' WHERE slug = 'taza'").run(); for (const r of ['/', '/productos/taza']) { const p = await v.pide(r); noContiene(p, '<b>x'); contiene(p, '&lt;b&gt;'); } })],
];
