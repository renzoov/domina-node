import { readFile, writeFile, appendFile, readdir, stat, mkdir, rm, rename } from 'node:fs/promises'; import { join, basename, extname } from 'node:path'; import fs from 'node:fs';
await mkdir('tmp/a/b', { recursive: true }); await writeFile('tmp/a/uno.txt', 'hola ñ'); await appendFile('tmp/a/uno.txt', '\nfin');
console.log(await readFile('tmp/a/uno.txt', 'utf8')); console.log(await readFile('tmp/a/uno.txt'));
console.log((await stat('tmp/a/uno.txt')).size, await readdir('tmp/a')); await rename('tmp/a/uno.txt', 'tmp/a/dos.txt');
for (const f of [() => readFile('tmp/nada.txt'), () => mkdir('tmp/a'), () => readdir('tmp/x'), () => readFile('tmp/a')]) try { await f(); } catch (e) { console.log(e.code, e.syscall, e.message); }
console.log(basename(join('x', '..', 'y', 'z.txt'), '.txt'), extname('a.tar.gz'));
try { fs.readFileSync('nada.txt'); } catch (e) { console.log(e.code, e.message); }
try { await readFile(undefined); } catch (e) { console.log(e.name, e.code, e.message); }
await rm('tmp', { recursive: true }); console.log(fs.existsSync('tmp'));
