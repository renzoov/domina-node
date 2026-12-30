// Sirve dist/ como lo hará Cloudflare Pages, en un puerto libre. Lo usan las herramientas que miran la web ya construida.
import { createServer } from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.pdf': 'application/pdf', '.png': 'image/png', '.ico': 'image/x-icon' }, D = path.resolve('dist');
export const servir = () => new Promise((si) => { const s = createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = [u, u + '.html', path.posix.join(u, 'index.html')].map((x) => path.join(D, x)).find((x) => x.startsWith(D) && fs.existsSync(x) && fs.statSync(x).isFile());
  r.writeHead(f ? 200 : 404, { 'Content-Type': TIPO[path.extname(f ?? '.html')] ?? 'application/octet-stream' }); fs.createReadStream(f ?? path.join(D, '404.html')).pipe(r);
}).listen(0, '127.0.0.1', () => si({ base: `http://127.0.0.1:${s.address().port}`, cierra: () => { s.closeAllConnections(); s.close(); } })); });
