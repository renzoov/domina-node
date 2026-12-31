// La orden: node src/cli.js <carpeta> [--por tipo|fecha] [--hazlo]
import { parseArgs } from 'node:util';
import { aplicar, planear } from './organizar.js';

const USO = 'Uso: node src/cli.js <carpeta> [--por tipo|fecha] [--hazlo]';

function leerOrden() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      por: { type: 'string', default: 'tipo' },
      hazlo: { type: 'boolean', default: false },
    },
  });
  if (positionals.length !== 1) throw new Error('Dime una carpeta');
  if (!['tipo', 'fecha'].includes(values.por)) throw new Error(`No sé ordenar por «${values.por}»`);
  return { carpeta: positionals[0], ...values };
}

function contar({ movidos, fallos }) {
  console.log(`${movidos} archivos movidos`);
  for (const f of fallos) console.error(`No pude con ${f.de}: ${f.motivo}`);
  if (fallos.length) process.exitCode = 1;
}

let orden;
try {
  orden = leerOrden();
} catch (error) {
  console.error(`${error.message}\n${USO}`);
  process.exit(2);
}

try {
  const plan = await planear(orden.carpeta, { por: orden.por });
  if (!plan.length) console.log('Nada que mover');
  else if (orden.hazlo) contar(await aplicar(orden.carpeta, plan));
  else {
    for (const { de, a } of plan) console.log(`${de} → ${a}`);
    console.log(`\n${plan.length} archivos. Aún no he tocado nada: añade --hazlo para moverlos.`);
  }
} catch (error) {
  console.error(error.code === 'ENOENT' ? `No existe ${orden.carpeta}` : error.message);
  process.exitCode = 1;
}
