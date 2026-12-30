// Repite los casos sensibles al orden: node repite.mjs <navegador> [veces]
import fs from 'node:fs'; import pw from 'playwright'; import { servidor } from './servidor.mjs'; import { normaliza } from './normaliza.mjs';
const [, , nav, veces = 20] = process.argv; const E = JSON.parse(fs.readFileSync('esperado.json')); const s = servidor(0); const b = await pw[nav].launch(); const p = await b.newPage(); await p.goto(`http://localhost:${s.address().port}/`); await p.waitForFunction('window.lista');
const t = []; for (const c of ['02-fases.mjs', '03-ticks.mjs', '09-contrapresion.mjs', '18-bloqueo.mjs']) { let mal = 0; for (let i = 0; i < veces; i++) { const r = await p.evaluate((x) => ejecuta(x), { archivos: { [c]: fs.readFileSync('casos/' + c, 'utf8') }, principal: c, rapido: i % 2 === 0 }); if (normaliza(r.salida) !== E[c].salida) mal++; } t.push(`${c.slice(0, 2)}: ${mal} fallos de ${veces}`); }
console.log(nav, t.join('; ')); await b.close(); s.close();
