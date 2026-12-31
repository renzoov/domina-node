import { cierto, igual } from './ayuda.mjs';
import { tienda, texto } from './tienda.mjs';
import { contiene, noContiene } from './web.mjs';
const TODOS = ['botella', 'lampara', 'libreta', 'mochila', 'paraguas', 'taza'];
const busca = async (v, campos) => { const r = await v.pide(`/?${new URLSearchParams(campos)}`); igual(r.estado, 200, `/?${new URLSearchParams(campos)}`); return { r, salen: [...new Set([...r.texto.matchAll(/href="\/productos\/([\w-]+)"/g)].map((m) => m[1]))].sort() }; };
const valor = (r, n) => { const c = (r.texto.match(/<input\b[^>]*>/g) ?? []).find((x) => new RegExp(`name="${n}"`).test(x)); cierto(c, `En la portada falta el campo «${n}»`); return /\bvalue="([^"]*)"/.exec(c)?.[1] ?? ''; };
export default [
  ['La portada tiene el formulario, y salen todos', () => tienda(async (v) => { const { r, salen } = await busca(v, {}); igual(salen, TODOS); igual([valor(r, 'busca'), valor(r, 'hasta')], ['', '']); cierto((r.texto.match(/<form\b[^>]*>/g) ?? []).some((f) => !/method="post"/i.test(f)), 'El formulario debe enviarse por la dirección, no con post'); })],
  ['Busca en el nombre y en la descripción', () => tienda(async (v) => { igual((await busca(v, { busca: 'taza' })).salen, ['taza']); igual((await busca(v, { busca: 'hojas' })).salen, ['libreta'], 'Con «hojas», de la descripción'); igual((await busca(v, { busca: '  ' })).salen, TODOS, 'Con solo espacios'); })],
  ['Sin importar mayúsculas ni acentos', () => tienda(async (v) => { for (const b of ['lampara', 'LÁMPARA', 'calida', 'Lámpara de']) igual((await busca(v, { busca: b })).salen, ['lampara'], `Con «${b}»`); })],
  ['`%` y `_` no son comodines, ni una comilla rompe nada', () => tienda(async (v) => { for (const b of ['%', '_', "'", '" OR 1=1']) igual((await busca(v, { busca: b })).salen, [], `Con «${b}»`); })],
  ['El precio máximo, con coma o sin ella', () => tienda(async (v) => { igual((await busca(v, { hasta: '20' })).salen, ['botella', 'libreta', 'taza']); igual((await busca(v, { hasta: '12,50' })).salen, ['libreta', 'taza'], 'Con 12,50, el que cuesta justo eso entra'); igual((await busca(v, { hasta: '12,49' })).salen, ['libreta']); igual((await busca(v, { hasta: 'mucho' })).salen, TODOS, 'Con un precio que no se entiende'); })],
  ['Los dos juntos, y el formulario los recuerda', () => tienda(async (v) => { const { r, salen } = await busca(v, { busca: 'de', hasta: '15' }); igual(salen, ['libreta', 'taza']); igual([valor(r, 'busca'), valor(r, 'hasta')], ['de', '15']); const x = await busca(v, { busca: '"><script>x' }); noContiene(x.r, '<script>x'); })],
  ['Si no hay nada, lo dice', () => tienda(async (v) => { contiene(texto((await busca(v, { busca: 'zapato' })).r), 'No hay nada así'); noContiene((await busca(v, {})).r, 'No hay nada así'); })],
];
