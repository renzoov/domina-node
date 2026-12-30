// Ejecuta cada caso dos veces en Node 26 real, cada uno en su carpeta; tres a la vez.
import fs from 'node:fs'; import path from 'node:path'; import { execFile } from 'node:child_process'; import { normaliza, error } from './normaliza.mjs';
const node = path.resolve('node_modules/node-win-x64/bin/node.exe'); const casos = fs.readdirSync('casos').filter((f) => /\.[cm]js$/.test(f)); const sale = {};
const corre = (c, n) => new Promise((si) => { const d = path.resolve(`tmp/run-${c.slice(0, 2)}-${n}`); fs.cpSync('casos', d, { recursive: true }); execFile(node, [c], { cwd: d, timeout: 15000 }, (e, o, x) => si({ codigo: e ? e.code ?? 'corte' : 0, salida: normaliza(o), error: error(x), crudo: x })); });
await Promise.all([0, 1, 2].map(async () => { let c; while ((c = casos.shift())) { const a = await corre(c, 1), b = await corre(c, 2); if (a.salida !== b.salida) console.log('INESTABLE', c); sale[c] = a; } }));
fs.writeFileSync('esperado.json', JSON.stringify(sale, Object.keys(sale).sort().concat('codigo', 'salida', 'error', 'crudo'), 1));
for (const c of Object.keys(sale).sort()) console.log(c, sale[c].codigo, sale[c].salida.length, sale[c].error.slice(0, 90));
