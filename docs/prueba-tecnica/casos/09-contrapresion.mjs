import { Writable, Readable, getDefaultHighWaterMark } from 'node:stream';
console.log(getDefaultHighWaterMark(false) >= 16384, getDefaultHighWaterMark(true));
const lento = new Writable({ highWaterMark: 10, write(t, c, cb) { console.log('escribe', t.length, 'en cola', this.writableLength); setTimeout(cb, 10); } });
let i = 0; const sigue = () => { while (i < 8) { const ok = lento.write('abcd'); i++; console.log('write', i, ok, lento.writableLength, lento.writableNeedDrain); if (!ok) { lento.once('drain', () => { console.log('drain'); sigue(); }); return; } } lento.end(() => console.log('terminado')); };
sigue(); await new Promise((r) => lento.on('close', r));
let n = 0; const f = new Readable({ highWaterMark: 6, read() { console.log('read', n); this.push(n < 4 ? String(n++).repeat(4) : null); } });
f.on('data', (d) => { console.log('data', d.toString()); f.pause(); setTimeout(() => f.resume(), 5); }); f.on('end', () => console.log('end'));
