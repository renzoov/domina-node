import { EventEmitter, once, on } from 'node:events';
class Tienda extends EventEmitter {}
const t = new Tienda();
t.on('venta', (p, n) => console.log('A', p, n)); t.prependListener('venta', () => console.log('primero')); t.once('venta', () => console.log('una vez'));
console.log(t.emit('venta', 'pan', 2), t.emit('venta', 'te', 1), t.emit('nada'));
console.log(t.listenerCount('venta'), t.eventNames());
setTimeout(() => t.emit('abre', 'hoy'), 5); console.log(await once(t, 'abre'));
setTimeout(() => { t.emit('dato', 1); t.emit('dato', 2); }, 5);
for await (const [v] of on(t, 'dato')) { console.log('dato', v); if (v === 2) break; }
try { t.emit('error', new Error('sin quien escuche')); } catch (e) { console.log(e.message); }
