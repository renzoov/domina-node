// La orden: node src/cli.js <carpeta> <destino> [--ancho 200] [--hilos 4] [--compara]
import { availableParallelism } from 'node:os';
import { parseArgs } from 'node:util';
import { hacerTodas } from './todas.js';

const USO = 'Uso: node src/cli.js <carpeta> <destino> [--ancho 200] [--hilos 4] [--compara]';

function leerOrden() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      ancho: { type: 'string', default: '200' },
      hilos: { type: 'string', default: String(availableParallelism()) },
      compara: { type: 'boolean' },
    },
  });
  if (positionals.length !== 2) throw new Error('Faltan la carpeta o el destino');
  const [ancho, hilos] = ['ancho', 'hilos'].map((n) => {
    const x = Number(values[n]);
    if (!Number.isInteger(x) || x < 1) throw new Error(`--${n} debe ser un número entero desde 1`);
    return x;
  });
  return { carpeta: positionals[0], destino: positionals[1], ancho, hilos, compara: values.compara };
}

let orden;
try {
  orden = leerOrden();
} catch (error) {
  console.error(`${error.message}\n${USO}`);
  process.exit(2);
}

const { carpeta, destino, ancho } = orden;
const mide = async (hilos) => {
  const inicio = performance.now();
  const r = await hacerTodas(carpeta, destino, { ancho, hilos, siempre: orden.compara });
  return { ...r, ms: Math.round(performance.now() - inicio) };
};

try {
  if (orden.compara) {
    await mide(orden.hilos);                               // la primera vez se leen del disco: no cuenta
    for (const n of [1, 2, 4]) console.log(`${n} ${n === 1 ? 'hilo ' : 'hilos'}  ${(await mide(n)).ms} ms`);
  } else {
    const { hechas, saltadas, fallos, ms } = await mide(orden.hilos);
    console.log(`${hechas} miniaturas en ${ms} ms`);
    if (saltadas) console.log(`${saltadas} ya estaban`);
    for (const f of fallos) console.error(`No pude con ${f.archivo}: ${f.motivo}`);
    if (fallos.length) process.exitCode = 1;
  }
} catch (error) {
  console.error(error.code === 'ENOENT' ? `No existe ${carpeta}` : error.message);
  process.exitCode = 1;
}
