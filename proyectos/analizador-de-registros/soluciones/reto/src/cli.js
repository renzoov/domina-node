// La orden: node src/cli.js <archivo> [--json]
import { parseArgs } from 'node:util';
import { analizar } from './analizar.js';
import { aMomento, lineas, resumir } from './registro.js';

const numero = new Intl.NumberFormat('es', { useGrouping: 'always' });

function pintar({ peticiones, ilegibles, estados, rutas, tiempos }) {
  const fila = (nombre, valor, mas = '') => {
    console.log(`  ${nombre.padEnd(24)}${String(valor).padStart(12)}  ${mas}`);
  };
  const rotas = ilegibles ? ` (y ${numero.format(ilegibles)} líneas que no entiendo)` : '';
  console.log(`${numero.format(peticiones)} peticiones${rotas}`);
  console.log('\nRespuestas');
  for (const [familia, n] of Object.entries(estados)) fila(familia, numero.format(n));
  console.log('\nTiempos');
  for (const [p, ms] of Object.entries(tiempos)) fila(p, ms === null ? '-' : `${numero.format(ms)} ms`);
  console.log('\nMás pedidas');
  for (const r of rutas) {
    fila(r.ruta, numero.format(r.veces), r.fallos ? `${numero.format(r.fallos)} fallos` : '');
  }
}

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { json: { type: 'boolean' }, desde: { type: 'string' }, hasta: { type: 'string' } },
  });
  const { desde, hasta } = values;
  for (const x of [desde, hasta]) if (x !== undefined) aMomento(x);
  const [archivo] = positionals, rato = { desde, hasta };
  const resumen = await (archivo ? analizar(archivo, rato) : resumir(lineas(process.stdin), rato));
  if (values.json) console.log(JSON.stringify(resumen));
  else pintar(resumen);
} catch (error) {
  console.error(error.code === 'ENOENT' ? `No existe ${error.path}` : error.message);
  process.exitCode = error instanceof RangeError ? 2 : 1;
}
