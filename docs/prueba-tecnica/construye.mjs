import { rolldown } from 'rolldown'; import { resolve } from 'node:path'; import fs from 'node:fs'; import zlib from 'node:zlib';
const p = resolve('sim/proceso.js');
const b = await rolldown({ input: 'sim/obrero.js', platform: 'browser', resolve: { alias: { 'process/': p, process: p, 'safe-buffer': 'buffer', stream: 'readable-stream' } }, transform: { define: { 'process.env.NODE_ENV': '"production"', 'process.env.READABLE_STREAM': '"disable"', global: 'globalThis' } } });
await b.write({ file: 'obrero.js', format: 'iife', minify: true });
const c = fs.readFileSync('obrero.js'); console.log('obrero.js', c.length, 'br', zlib.brotliCompressSync(c).length);
