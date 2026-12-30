// Lo que comparten la web y las herramientas: leer los bloques especiales de una lección y dar nombre a cada programa.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { cartero } from './cartero.mjs';

/** Un bloque puede llevar varios archivos, separados por líneas «--- nombre ---». El primero es el principal.
 * @param {string} texto @param {string} principal @returns {Record<string, string>} */
export function archivosDe(texto, principal) {
  const r = {}; let n = principal, l = [];
  for (const x of texto.split('\n')) { const m = x.match(/^--- (\S+) ---$/); if (m) { r[n] = l.join('\n').replace(/\n+$/, '') + '\n'; n = m[1]; l = []; } else l.push(x); }
  r[n] = l.join('\n').replace(/\n+$/, '') + '\n'; return r;
}
/** `editor fases.mjs pide="GET /hola"` → { tipo, nombre, op: { pide } , args }
 * @param {string} [info] @returns {{ tipo: string, nombre: string | undefined, args: string[], op: Record<string, string> }} */
export function cabecera(info = '') {
  const [tipo = '', ...resto] = info.match(/[\w-]+="[^"]*"|\S+/g) ?? [], op = {}, sueltos = [];
  for (const x of resto) { const m = x.match(/^([\w-]+)="([^"]*)"$/) ?? x.match(/^([a-z]\w*)=(\S+)$/); if (m) op[m[1]] = m[2]; else sueltos.push(x); }
  if (op.pide) op.pide = op.pide.replaceAll("'", '"'); // dentro del bloque, el JSON va con comillas simples
  return { tipo, nombre: sueltos[0], args: op.args ? op.args.split(' ') : [], op };
}
export const clave = (p) => createHash('sha1').update(JSON.stringify([p.archivos, p.principal, p.args ?? [], p.banderas ?? [], ...(p.entrada ? [p.entrada] : [])])).digest('hex').slice(0, 14);
/** `linux=si`: se ejecuta con las rutas de Linux, para que el resultado no dependa de la computadora que construye la web. `linux=barras` solo cambia las barras de la salida */
const banderas = (op) => [...(op.linux ? ['@' + (op.linux === 'barras' ? 'barras' : 'linux')] : []), ...(op.con ? op.con.split(' ') : [])];
/** `base=notas`: el programa empieza con las tablas de src/datos/bases/notas.sql, y `base=notas.json`, con esas colecciones.
 * `base=drizzle` añade además los archivos de src/datos/bases/drizzle/: el esquema y la conexión. Si el bloque trae uno con el mismo nombre, vale el suyo.
 * @param {Record<string, string>} archivos @param {string} [base] @returns {Record<string, string>} */
export function conBase(archivos, base) {
  if (!base) return archivos; const D = 'src/datos/bases/', lee = (f) => fs.readFileSync(D + f, 'utf8').replace(/\r\n/g, '\n');
  if (/\./.test(base) || !fs.existsSync(D + base)) return { ...archivos, [base.endsWith('.json') ? 'base.json' : 'base.sql']: lee(base.replace(/^(\w+)$/, '$1.sql')) };
  const r = { ...archivos }; for (const f of fs.readdirSync(D + base, { recursive: true }).map((x) => String(x).replaceAll('\\', '/')).sort()) if (/\.\w+$/.test(f)) r[f] ??= lee(base + '/' + f);
  if (base === 'mongoose') r['base.json'] ??= lee('notas.json'); else r['base.sql'] ??= lee('notas.sql'); return r;
}
/** De un bloque de código al programa que hay que ejecutar */
export function programa(info, texto) {
  const c = cabecera(info), principal = c.nombre ?? 'programa.mjs', archivos = conBase(archivosDe(texto, principal), c.op.base);
  if (c.op.pide) return { archivos: { ...archivos, '_pide.mjs': cartero(principal, c.op.pide) }, principal: '_pide.mjs', args: [], banderas: banderas(c.op) };
  return { archivos, principal, args: c.args, banderas: banderas(c.op), ...(c.op.entrada ? { entrada: c.op.entrada.replaceAll('\\n', '\n') } : {}) };
}
/** Un «Haz que funcione»: el código del alumno y la prueba van en el mismo archivo */
export const conPrueba = (e, codigo) => ({ archivos: conBase({ ...(e.archivos ?? {}), [e.archivo ?? 'programa.mjs']: codigo.trimEnd() + '\n' + (e.prueba ? e.prueba.trimEnd() + '\n' : '') }, e.base), principal: e.archivo ?? 'programa.mjs', args: e.args ?? [], banderas: [], ...(e.entrada ? { entrada: e.entrada } : {}) });
/** Quita lo que cambia de una computadora a otra: carpetas y líneas internas de Node */
export function limpia(t) {
  // Al quitar la última línea interna de la pila hay que conservar la llave que abre los datos del error
  // TypeORM trae mapas de su código: su `src/` aparece como si fuera la de este proyecto
  const q = t.replace(/\r\n/g, '\n').replace(/(?:file:\/\/\/)?[A-Z]:[\\/][^\s'"()]*?[\\/]domina-node[\\/]src[\\/]/g, '/app/node_modules/typeorm/src/').replace(/(?:file:\/\/\/)?[A-Z]:[\\/][^\s'"()]*?[\\/]node_modules[\\/][^\s'"():]*/g, (m) => '/app/' + m.slice(m.indexOf('node_modules')).replace(/\\+/g, '/')).replace(/(?:<br> &nbsp; &nbsp;at [^<]*)+(?=<\/pre>)/g, '').replace(/^\(node:\d+\) /gm, '').replace(/^\(Use `node --trace.*\n?/gm, '').replace(/\x1b\[\d+m/g, '').replace(/ \(\d+(?:\.\d+)?ms\)/g, '').replace(/^ℹ duration_ms .*\n/gm, '').replace(/(?:file:\/\/\/)?[A-Z]:[\\/][^\s'"()]*?[\\/]corre-\w+[\\/]?/g, (m) => (m.startsWith('file') ? 'file:///app/' : '/app/')).replace(/\/app\/[^\s'"():]*/g, (m) => m.replace(/\\+/g, '/')).replace(/(, \w+ | -> )'\/app\//g, "$1'").split('\n').filter((l) => !/^\s+at .*\(?node:/.test(l) && !/^\s+at .*<anonymous>\)?$/.test(l) && !/^\s+at .*node_modules/.test(l) && !/^node:/.test(l)).join('\n');
  return q.replace(/^((?:\s+at |[\w.]*Error).*[^{\n])\n(?=(?:  \w+: .*\n)+\})/gm, '$1 {\n').replace(/'\/app\/\//g, "'/app/");
}
