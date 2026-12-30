import http from 'node:http';
const notas = [{ id: 1, texto: 'pan' }];
const s = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/notas' && req.method === 'GET') { res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify(notas.filter((n) => n.texto.includes(u.searchParams.get('q') ?? '')))); }
  if (u.pathname === '/notas' && req.method === 'POST') { let c = ''; for await (const t of req) c += t; const n = { id: 2, ...JSON.parse(c) }; notas.push(n); res.writeHead(201, { 'content-type': 'application/json', 'X-Hecho': 'si' }); return res.end(JSON.stringify(n)); }
  if (u.pathname === '/trozos') { res.write('uno '); setTimeout(() => { res.write('dos '); res.end('tres'); }, 5); return; }
  if (u.pathname === '/vacio') { res.statusCode = 204; return res.end(); }
  res.writeHead(404); res.end('no esta');
});
s.listen(3456, async () => {
  const b = 'http://localhost:3456';
  for (const [p, o] of [['/notas'], ['/notas?q=z'], ['/notas', { method: 'POST', body: JSON.stringify({ texto: 'té ñ' }), headers: { 'Content-Type': 'application/json' } }], ['/notas'], ['/trozos'], ['/vacio'], ['/x']]) { const r = await fetch(b + p, o); console.log(r.status, r.statusText, r.ok, await r.text()); const h = Object.fromEntries(r.headers); delete h.date; console.log(h); }
  s.close(() => console.log('cerrado', s.listening));
});
