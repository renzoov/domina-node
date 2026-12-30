import http from 'node:http';
const s = http.createServer((req, res) => { res.end('a'); try { res.setHeader('x', '1'); } catch (e) { console.log(e.name, e.code, e.message); } try { res.writeHead(500); } catch (e) { console.log(e.code, e.message); } });
s.listen(3457, async () => {
  const otro = http.createServer(); otro.on('error', async (e) => { console.log(e.code, e.syscall, e.port, e.message); await fetch('http://localhost:3457'); 
    http.get('http://localhost:3457/x', (r) => { r.setEncoding('utf8'); r.on('data', (d) => console.log('get', r.statusCode, d)); r.on('end', () => { s.close(); s.closeAllConnections(); }); }); });
  otro.listen(3457);
});
s.on('close', async () => { try { await fetch('http://localhost:3457'); } catch (e) { console.log(e.name, e.message, e.cause.code.startsWith('ECONN')); } });
