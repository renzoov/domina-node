// Convierte las fichas de dist/ en los PDF que se descargan, en public/pdf/ y dist/pdf/. Uso: npm run build && npm run fichas
// Solo hace las que cambiaron: guarda una huella de cada una, y `npm run enlaces` avisa si un PDF se quedó viejo.
import { createHash } from 'node:crypto'; import fs from 'node:fs';
export const HUELLAS = 'src/datos/fichas.json', huella = (s) => createHash('sha256').update(fs.readFileSync(`dist/ficha/${s}.html`, 'utf8').match(/<main[\s\S]*<\/main>/)[0] + fs.readFileSync('src/pages/ficha/[seccion].astro', 'utf8').replace(/\r\n/g, '\n').split('<style')[1]).digest('hex').slice(0, 16);
export const todas = () => fs.readdirSync('dist/ficha').filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)).sort(), viejas = () => { const h = fs.existsSync(HUELLAS) ? JSON.parse(fs.readFileSync(HUELLAS, 'utf8')) : {}; return todas().filter((s) => h[s] !== huella(s) || !fs.existsSync(`public/pdf/domina-node-${s}.pdf`)); };
if (import.meta.main) {
  const { chromium } = await import('playwright'), { servir } = await import('./web.mjs'), cola = process.argv.includes('--todo') ? todas() : viejas(), n = cola.length; for (const d of ['public/pdf', 'dist/pdf']) fs.mkdirSync(d, { recursive: true });
  if (n) { const w = await servir(), b = await chromium.launch();
    await Promise.all([1, 2, 3].map(async () => { const p = await b.newPage(); for (let s; (s = cola.shift()); ) {
      await p.goto(`${w.base}/ficha/${s}`); await p.evaluate(() => document.fonts.ready); const x = await p.pdf({ preferCSSPageSize: true, printBackground: true, scale: 0.75, tagged: true });
      for (const d of ['public', 'dist']) fs.writeFileSync(`${d}/pdf/domina-node-${s}.pdf`, x); console.log(`${s}: ${(x.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length} páginas, ${Math.round(x.length / 1024)} kB`); } }));
    await b.close(); w.cierra(); }
  for (const s of todas()) fs.copyFileSync(`public/pdf/domina-node-${s}.pdf`, `dist/pdf/domina-node-${s}.pdf`);
  fs.writeFileSync(HUELLAS, JSON.stringify(Object.fromEntries(todas().map((s) => [s, huella(s)])), null, 1) + '\n'); console.log(`${n} fichas nuevas de ${todas().length}`);
}
