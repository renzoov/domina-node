// El código de los proyectos: carpetas en proyectos/<slug>. base/ es lo que se descarga; soluciones/pasoN, los archivos que cambian en cada paso.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
export type Archivos = Record<string, string>;
const lee = (d: string): Archivos => (existsSync(d) ? Object.fromEntries(readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e): [string, string] => { const f = join(e.parentPath, e.name); return [f.slice(d.length + 1).replaceAll('\\', '/'), readFileSync(f, 'utf8').replaceAll('\r\n', '\n')]; }).sort(([a], [b]) => (a < b ? -1 : 1))) : {});
export interface Descargable { base: Archivos; pasos: Archivos[]; /** Nuestra solución de «Ahora tú solo». No se enseña: solo sirve para probarlo */ reto: Archivos; /** Cambia si cambia cualquier archivo */ huella: string }
export function descargable(slug: string): Descargable {
  const d = join(process.cwd(), 'proyectos'), suyo = lee(join(d, slug, 'base')), usa = JSON.parse(suyo['package.json']).dependencies ?? {}, con = (p: string, ...c: string[]) => (usa[p] ? c : []);
  // Según los paquetes que usa: visitar la app, y las bases de datos
  const piezas = ['comun', ...(Object.keys(usa).length ? ['comun-web'] : []), ...con('embedded-postgres', 'comun-postgres', 'comun-bases'), ...con('mongodb-memory-server-core', 'comun-mongo', 'comun-bases'), ...con('redis', 'comun-redis', 'comun-bases')];
  const base = { ...Object.assign({}, ...piezas.map((p) => lee(join(d, p)))), ...(usa.redis && { 'pruebas/redis-mini.mjs': readFileSync(join(process.cwd(), 'motor/redis.js'), 'utf8').replaceAll('\r\n', '\n') }), ...suyo };
  const pasos = Array.from({ length: Object.keys(base).filter((f) => /^pruebas\/paso\d+\.mjs$/.test(f)).length }, (_, i) => lee(join(d, slug, `soluciones/paso${i + 1}`)));
  const reto = lee(join(d, slug, 'soluciones/reto'));
  return { base, pasos, reto, huella: createHash('sha256').update(JSON.stringify([base, pasos, reto])).digest('hex').slice(0, 16) };
}
/** Lo que conviene saber antes de «npm install» */
export const notaBase = (usa: Record<string, string>) => (usa['mongodb-memory-server-core'] ? 'Trae su propio MongoDB: la primera vez lo descarga (unos cientos de MB) y lo guarda para las siguientes.' : '') + (usa['embedded-postgres'] ? `${usa['mongodb-memory-server-core'] ? ' ' : ''}Trae su propio PostgreSQL dentro de node_modules (más de 100 MB). Si ya tienes uno, no se toca.` : '');
