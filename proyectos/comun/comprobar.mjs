// Comprueba los pasos del proyecto. «npm run paso 2» mira el 2; «npm run paso», todos. «npm run paso reto» mira lo que haces sin guía.
import { readdirSync } from 'node:fs';
if (Number(process.versions.node.split('.')[0]) < 24) { console.log(`Tienes Node ${process.versions.node}. Hace falta el 24 o uno más nuevo.`); process.exit(1); }
const hay = readdirSync(new URL('pruebas', import.meta.url)).filter((f) => /^paso\d+\.mjs$/.test(f)).length, pide = process.argv[2];
if (pide !== undefined && pide !== 'reto' && !(Number(pide) >= 1 && Number(pide) <= hay)) { console.log(`Este proyecto tiene ${hay} pasos. Por ejemplo: npm run paso 1. Y al terminar: npm run paso reto`); process.exit(1); }
const dice = (e) => (e instanceof Error ? e.message : String(e)).trim().split('\n').slice(0, 8).map((l) => l.slice(0, 300)).join('\n    ');
// Un error que se escapa de tu código no corta las comprobaciones: cuenta como fallo de la que estaba en marcha
let escapa = () => {};
const cual = (e) => { const donde = /src[\\/][\w-]+\.js:\d+/.exec(e?.stack ?? '')?.[0].replace('\\', '/'); return `${e?.message ?? e}${donde ? ` (${donde})` : ''}`; };
const suelto = (e) => escapa(new Error(`Nadie atrapó este error: ${cual(e)}`));
// Los errores que tu código enseña con console.error, en una línea y sin repetir
const enseña = console.error, dichos = new Set(); console.error = (...a) => { if (!(a[0] instanceof Error)) return enseña(...a); const l = `    Tu console.error dice: ${cual(a[0])}`; if (!dichos.has(l)) { dichos.add(l); console.log(l); } };
process.on('uncaughtException', suelto); process.on('unhandledRejection', suelto);
const limite = (promesa) => { let reloj; return Promise.race([promesa, new Promise((_, no) => { escapa = no; reloj = setTimeout(() => no(new Error('No termina: han pasado 20 segundos. ¿Falta responder, o cerrar algo?')), 20_000); })]).finally(() => clearTimeout(reloj)); };
let mal = 0;
for (const n of pide ? [pide === 'reto' ? pide : Number(pide)] : Array.from({ length: hay }, (_, i) => i + 1)) {
  const reto = n === 'reto'; console.log(reto ? '\nAhora tú solo' : `\nPaso ${n}`); dichos.clear(); let falla = 0;
  const pruebas = await import(`./pruebas/${reto ? n : `paso${n}`}.mjs`).then((m) => m.default, (e) => [['Tu código se puede cargar', () => { throw e; }]]);
  for (const [nombre, prueba] of pruebas) {
    try { await limite((async () => prueba())()); console.log(`  ✓ ${nombre}`); } catch (e) { falla++; console.log(`  ✗ ${nombre}\n    ${dice(e)}`); }
  }
  console.log(falla ? `\n${falla === 1 ? 'Falta una' : `Faltan ${falla}`}.` : reto ? '\nReto superado. Márcalo en la web.' : '\nPaso superado. Márcalo en la web.'); mal += falla;
}
for (const apaga of globalThis.alTerminar ?? []) await apaga();
// Sin process.exit aquí: en Windows, Node 24 falla si se corta justo después de usar fetch. Si algo queda abierto, se corta al segundo
process.exitCode = mal ? 1 : 0; setTimeout(() => { process.removeAllListeners('exit'); process.exit(); }, 1000).unref();
