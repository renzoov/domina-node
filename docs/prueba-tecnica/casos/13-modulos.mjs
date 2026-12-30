import suma, { PI, cuenta, sube } from './lib/mates.mjs'; import * as todo from './lib/mates.mjs'; import datos from './lib/datos.json' with { type: 'json' }; import { basename } from 'path';
console.log(suma(1, 2), PI, datos, Object.keys(todo)); sube(); console.log(cuenta, basename(import.meta.filename), import.meta.url.startsWith('file:'));
const { default: s2 } = await import('./lib/mates.mjs'); console.log(s2 === suma);
try { await import('./lib/no.mjs'); } catch (e) { console.log(e.code); } try { await import('no-instalado'); } catch (e) { console.log(e.code, e.message.split(' imported')[0]); }
