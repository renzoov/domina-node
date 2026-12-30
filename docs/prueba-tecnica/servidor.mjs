import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import { pathToFileURL } from 'node:url';
const TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json' };
// Solo sirve estos archivos. casos.json se arma al pedirlo.
export const servidor = (puerto, donde) => http.createServer((q, r) => { const f = q.url === '/' ? 'pagina.html' : q.url === '/telefono' ? 'telefono.html' : q.url.slice(1);
  if (!['pagina.html', 'telefono.html', 'obrero.js', 'casos.json'].includes(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', TIPOS[f.split('.').pop()]);
  if (f !== 'casos.json') return r.end(fs.readFileSync(f)); const E = JSON.parse(fs.readFileSync('esperado.json')), lee = (n) => fs.readFileSync('casos/' + n, 'utf8');
  r.end(JSON.stringify({ lib: Object.fromEntries(['lib/mates.mjs', 'lib/viejo.cjs', 'lib/datos.json'].map((n) => [n, lee(n)])), casos: Object.entries(E).map(([n, e]) => ({ n, src: lee(n), ...e, crudo: undefined })) })); }).listen(puerto, donde);
if (import.meta.url === pathToFileURL(process.argv[1]).href) { servidor(4390, '0.0.0.0'); for (const l of Object.values(os.networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log(`http://${l.address}:4390/telefono`); }
