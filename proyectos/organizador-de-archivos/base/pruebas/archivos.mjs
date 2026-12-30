import { existsSync, mkdirSync, readFileSync, readdirSync, utimesSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
/** Crea archivos: { 'a.txt': 'contenido' } o { 'a.txt': ['contenido', '2026-07-01'] } */
export function pon(d, archivos) { for (const [n, v] of Object.entries(archivos)) { const [t, dia] = [v].flat(), f = join(d, n); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, t); if (dia) utimesSync(f, new Date(`${dia}T12:00`), new Date(`${dia}T12:00`)); } }
/** Todo lo que hay, con su contenido. Los archivos ocultos no salen. */
export const hay = (d) => Object.fromEntries(readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => { const f = join(e.parentPath, e.name); return [f.slice(d.length + 1).replaceAll('\\', '/'), readFileSync(f, 'utf8')]; }).sort(([a], [b]) => (a < b ? -1 : 1)));
export const existe = (d, f) => existsSync(join(d, f));
/** El plan, con barras normales y en orden, para compararlo igual en Windows. */
export const limpio = (plan) => plan.map(({ de, a }) => `${de} → ${a.replaceAll('\\', '/')}`);
