import { setTimeout as espera, setImmediate as yaMismo } from 'node:timers/promises';
console.log(await espera(10, 'valor')); console.log(await yaMismo('ya'));
const c = new AbortController(); setTimeout(() => c.abort(), 10);
try { await espera(1000, null, { signal: c.signal }); } catch (e) { console.log(e.name, e.code, e.message); }
const r = await Promise.race([espera(50, 'lento'), espera(20, 'rapido')]); console.log(r);
