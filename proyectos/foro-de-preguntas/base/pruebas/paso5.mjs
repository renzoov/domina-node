import { igual } from './ayuda.mjs';
import { bien, falla, foro } from './foro.mjs';
const Q = 'query ($n: Int, $d: String, $e: String, $o: Orden) { preguntas(primeras: $n, despues: $d, etiqueta: $e, orden: $o) { nodos { id } siguiente } }';
const llena = (sql) => sql("INSERT INTO preguntas (persona_id, titulo, texto, votos) SELECT 1, 'p' || i, 'x', i % 4 FROM generate_series(1, 20) i");
/** Recorre todas las páginas */
const todas = async (pide, x, entre) => { const ids = []; let d = null, v = 0; do { const p = bien(await pide(Q, { ...x, d })).preguntas; ids.push(p.nodos.map((n) => Number(n.id))); d = p.siguiente; await entre?.(); } while (d && ++v < 30); return ids; };
export default [
  ['Página a página se ven todas, una vez', () => foro(async (pide, { sql }) => { await llena(sql); const p = await todas(pide, { n: 10, o: 'RECIENTES' }); igual(p.map((x) => x.length), [10, 10, 3]); igual(p.flat(), Array.from({ length: 23 }, (_, i) => 23 - i)); })],
  ['La última página lo dice: `siguiente` es null, aunque esté llena', () => foro(async (pide) => { igual(bien(await pide(Q, { n: 3 })).preguntas.siguiente, null); igual(typeof bien(await pide(Q, { n: 2 })).preguntas.siguiente, 'string'); })],
  ['Si alguien pregunta mientras lees, no se repite ninguna', () => foro(async (pide, { sql }) => { await llena(sql); const ids = (await todas(pide, { n: 5, o: 'RECIENTES' }, () => sql("INSERT INTO preguntas (persona_id, titulo, texto) VALUES (1, 'nueva', 'x')"))).flat(); igual([ids.length, new Set(ids).size], [23, 23]); })],
  ['Por votos, con empates, tampoco se salta ninguna', () => foro(async (pide, { sql }) => { await llena(sql); const ids = (await todas(pide, { n: 4, o: 'VOTADAS' })).flat(), espera = (await sql('SELECT id FROM preguntas ORDER BY votos DESC, id DESC')).map((f) => f.id); igual(ids, espera); })],
  ['Por etiqueta', () => foro(async (pide) => { igual((await todas(pide, { n: 1, e: 'Funciones' })).flat(), [2, 1]); igual(bien(await pide(Q, { n: 5, e: 'nada' })).preguntas, { nodos: [], siguiente: null }); })],
  ['Un cursor inventado: `DATOS_INCORRECTOS`', () => foro(async (pide) => { for (const d of ['hola', 'e30', Buffer.from('["x",1]').toString('base64url')]) falla(await pide(Q, { n: 5, d }), 'DATOS_INCORRECTOS'); })],
];
