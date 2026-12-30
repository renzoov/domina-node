import fs from 'node:fs';
fs.readFile(import.meta.filename, () => {
  console.log('E/S');
  setTimeout(() => console.log('temporizador'), 0);
  setImmediate(() => { console.log('inmediato'); process.nextTick(() => console.log('tick del inmediato')); });
  setImmediate(() => console.log('inmediato 2'));
  process.nextTick(() => console.log('nextTick'));
  Promise.resolve().then(() => console.log('promesa'));
});
