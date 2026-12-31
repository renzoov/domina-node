// El código de los proyectos: carpetas en proyectos/<slug>. base/ es lo que se descarga; soluciones/pasoN, los archivos que cambian en cada paso.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
export type Archivos = Record<string, string>;
const lee = (d: string): Archivos => (existsSync(d) ? Object.fromEntries(readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e): [string, string] => { const f = join(e.parentPath, e.name); return [f.slice(d.length + 1).replaceAll('\\', '/'), readFileSync(f, 'utf8').replaceAll('\r\n', '\n')]; }).sort(([a], [b]) => (a < b ? -1 : 1))) : {});
export interface Descargable { base: Archivos; pasos: Archivos[]; /** Nuestra solución de «Ahora tú solo». No se enseña: solo sirve para probarlo */ reto: Archivos; /** Los pasos resueltos, en TypeScript. Solo en algunos: los que tienen proyectos/<slug>/typescript */ ts: Archivos | null; /** Cambia si cambia cualquier archivo */ huella: string }
export function descargable(slug: string): Descargable {
  const d = join(process.cwd(), 'proyectos'), suyo = lee(join(d, slug, 'base')), usa = JSON.parse(suyo['package.json']).dependencies ?? {}, con = (p: string, ...c: string[]) => (usa[p] ? c : []);
  // Según los paquetes que usa: visitar la app, y las bases de datos
  const piezas = ['comun', ...(Object.keys(usa).length ? ['comun-web'] : []), ...con('embedded-postgres', 'comun-postgres', 'comun-bases'), ...con('mongodb-memory-server-core', 'comun-mongo', 'comun-bases'), ...con('redis', 'comun-redis', 'comun-bases')];
  const base = { ...Object.assign({}, ...piezas.map((p) => lee(join(d, p)))), ...(usa.redis && { 'pruebas/redis-mini.mjs': readFileSync(join(process.cwd(), 'motor/redis.js'), 'utf8').replaceAll('\r\n', '\n') }), ...suyo };
  const pasos = Array.from({ length: Object.keys(base).filter((f) => /^pruebas\/paso\d+\.mjs$/.test(f)).length }, (_, i) => lee(join(d, slug, `soluciones/paso${i + 1}`)));
  const reto = lee(join(d, slug, 'soluciones/reto'));
  const suyos = lee(join(d, slug, 'typescript')), ts = Object.keys(suyos).length ? enTypeScript(Object.assign({}, base, ...pasos), { ...lee(join(d, 'comun-typescript')), ...suyos }) : null;
  return { base, pasos, reto, ts, huella: createHash('sha256').update(JSON.stringify([base, pasos, reto, ...(ts ? [ts] : [])])).digest('hex').slice(0, 16) };
}
// Los tipos de lo que no los trae
const TIPOS: Record<string, string> = { express: '^5.0.6', pg: '^8.23.1', ws: '^8.18.2', pdfmake: '^0.3.6' };
/** El proyecto terminado, con sus .ts en lugar de los .js. Las comprobaciones son las mismas: solo cambia el nombre de lo que abren */
function enTypeScript(hecho: Archivos, suyos: Archivos): Archivos {
  const hay = new Set(Object.keys(suyos).filter((f) => /^src\/.*\.ts$/.test(f)).map((f) => f.slice(4, -3)));
  for (const f of Object.keys(hecho)) if (/^src\/.*\.js$/.test(f) && !hay.has(f.slice(4, -3))) throw new Error(`Falta ${f} en TypeScript`);
  const nombra = (t: string) => t.replace(/\bsrc\/([\w-]+)\.js\b/g, (m, n) => (hay.has(n) ? `src/${n}.ts` : m)).replace('[\\w-]+\\.js:', '[\\w-]+\\.ts:');
  const resto = Object.entries(hecho).filter(([f]) => !/^src\/.*\.js$/.test(f)).map(([f, t]) => [f, /^(pruebas\/|comprobar|package\.json|[\w.]+config\.js)/.test(f) ? nombra(t) : t]);
  const todo: Archivos = { ...Object.fromEntries(resto), ...suyos }, p = JSON.parse(todo['package.json']), usa = p.dependencies ?? {};
  p.name += '-typescript'; p.scripts = { ...p.scripts, tipos: 'tsc' };
  p.devDependencies = Object.fromEntries(Object.entries({ ...p.devDependencies, ...Object.fromEntries(Object.entries(TIPOS).filter(([n]) => usa[n]).map(([n, v]) => [`@types/${n}`, v])), '@types/node': '^24.0.0', typescript: '^7.1.2' }).sort(([a], [b]) => (a < b ? -1 : 1)));
  todo['package.json'] = JSON.stringify(p, null, 2) + '\n';
  return Object.fromEntries(Object.entries(todo).sort(([a], [b]) => (a < b ? -1 : 1)));
}
/** Lo que conviene saber antes de «npm install» */
export const notaBase = (usa: Record<string, string>) => (usa['mongodb-memory-server-core'] ? 'Trae su propio MongoDB: la primera vez lo descarga (unos cientos de MB) y lo guarda para las siguientes.' : '') + (usa['embedded-postgres'] ? `${usa['mongodb-memory-server-core'] ? ' ' : ''}Trae su propio PostgreSQL dentro de node_modules (más de 100 MB). Si ya tienes uno, no se toca.` : '');
