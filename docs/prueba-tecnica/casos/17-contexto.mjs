import { AsyncLocalStorage } from 'node:async_hooks'; import { setTimeout as espera } from 'node:timers/promises'; import { EventEmitter } from 'node:events';
const als = new AsyncLocalStorage(); const visto = []; const di = (m) => visto.push(`${m} ${als.getStore()?.id}`);
async function paso(ms) { await espera(ms); di('tras await'); try { await espera(ms); throw new Error(); } catch { di('en catch'); } await Promise.all([espera(ms), otra()]); di('tras all'); }
const otra = async () => { await null; di('otra'); };
als.run({ id: 1 }, () => { paso(10); setTimeout(() => di('timeout'), 3); process.nextTick(() => di('tick')); Promise.resolve().then(() => di('then')); setImmediate(() => di('immediate')); });
als.run({ id: 2 }, () => paso(14)); di('fuera'); await espera(5); di('fuera 2');
await espera(150); console.log(visto.sort().join('\n'));
