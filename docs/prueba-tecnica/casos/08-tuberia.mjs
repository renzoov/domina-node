import { createReadStream, createWriteStream, writeFileSync, readFileSync, rmSync } from 'node:fs'; import { Transform, Readable } from 'node:stream'; import { pipeline } from 'node:stream/promises';
writeFileSync('g.txt', 'abc\n'.repeat(50000)); let trozos = 0;
const mayus = new Transform({ transform(t, c, cb) { trozos++; cb(null, t.toString().toUpperCase()); } });
await pipeline(createReadStream('g.txt'), mayus, createWriteStream('h.txt'));
const s = readFileSync('h.txt', 'utf8'); console.log(trozos, s.length, s.slice(0, 7)); 
for await (const x of Readable.from(['a', 'b', 'c'])) console.log(x);
try { await pipeline(createReadStream('no.txt'), createWriteStream('i.txt')); } catch (e) { console.log(e.code); }
for (const f of ['g.txt', 'h.txt', 'i.txt']) rmSync(f, { force: true });
