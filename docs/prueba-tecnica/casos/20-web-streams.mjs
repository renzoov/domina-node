import { Readable } from 'node:stream';
const ws = new ReadableStream({ start(c) { c.enqueue('a'); c.enqueue('b'); c.close(); } }).pipeThrough(new TransformStream({ transform(t, c) { c.enqueue(t.toUpperCase()); } }));
const l = ws.getReader(); for (;;) { const { value, done } = await l.read(); if (done) break; console.log(value); }
for await (const t of Readable.fromWeb(new Blob(['hola']).stream())) console.log(t.toString());
