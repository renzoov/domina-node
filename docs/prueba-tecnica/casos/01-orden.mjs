import { nextTick } from 'node:process';
console.log('1 inicio');
setTimeout(() => console.log('temporizador 5'), 5);
Promise.resolve().then(() => console.log('promesa'));
nextTick(() => console.log('nextTick'));
queueMicrotask(() => console.log('microtarea'));
console.log('2 fin');
