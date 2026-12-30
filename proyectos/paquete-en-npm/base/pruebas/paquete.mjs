// Empaqueta tu proyecto igual que «npm publish», pero sin publicar nada, y mira qué hay dentro.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { gunzipSync } from 'node:zlib';
export const ficha = () => JSON.parse(readFileSync('package.json', 'utf8'));
let ya;                                    // en cada paso basta con empaquetar una vez
export function empaqueta(d) {
  if (ya) return ya;
  const r = spawnSync(`npm pack --ignore-scripts --pack-destination "${d}"`, { shell: true, encoding: 'utf8', timeout: 20_000 }), tgz = readdirSync(d).find((f) => f.endsWith('.tgz'));
  if (!tgz) throw new Error(`«npm pack» no ha podido:\n${r.stderr.split('\n').filter((l) => /npm error/.test(l)).slice(0, 4).join('\n')}`);
  const b = gunzipSync(readFileSync(join(d, tgz))), archivos = {};
  for (let i = 0; i + 512 <= b.length && b[i];) { const nombre = b.toString('utf8', i, i + 100).replace(/\0.*$/s, ''), largo = parseInt(b.toString('latin1', i + 124, i + 136), 8); archivos[nombre.replace(/^package\//, '')] = b.toString('utf8', i + 512, i + 512 + largo); i += 512 + Math.ceil(largo / 512) * 512; }
  return (ya = archivos);
}
/** Lo deja en node_modules de una carpeta vacía, como si alguien lo hubiera instalado, y ejecuta un programa que lo usa. */
export function instala(d, archivos, programa) {
  const { name } = JSON.parse(archivos['package.json']);
  for (const [f, t] of Object.entries(archivos)) { const a = join(d, 'node_modules', name, f); mkdirSync(dirname(a), { recursive: true }); writeFileSync(a, t); }
  writeFileSync(join(d, 'usa.mjs'), programa.replaceAll('PAQUETE', name));
  const r = spawnSync(process.execPath, ['usa.mjs'], { cwd: d, encoding: 'utf8', timeout: 20_000 });
  return { codigo: r.status, sale: r.stdout.trim(), error: r.stderr };
}
