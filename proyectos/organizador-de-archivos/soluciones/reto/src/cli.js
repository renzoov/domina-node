// La orden: node src/cli.js <carpeta> [--por tipo|fecha] [--hazlo | --deshacer]
import { parseArgs } from 'node:util';
import { aplicar, deshacer, planear } from './organizar.js';
import { repetidos } from './repetidos.js';

const USO = 'Uso: node src/cli.js <carpeta> [--por tipo|fecha] [--hazlo | --deshacer]';

function leerOrden() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      por: { type: 'string', default: 'tipo' },
      hazlo: { type: 'boolean', default: false },
      deshacer: { type: 'boolean', default: false },
      repetidos: { type: 'boolean', default: false },
    },
  });
  if (positionals.length !== 1) throw new Error('Dime una carpeta');
  if (!['tipo', 'fecha'].includes(values.por)) throw new Error(`No sé ordenar por «${values.por}»`);
  if (values.hazlo && values.deshacer) throw new Error('Elige: --hazlo o --deshacer');
  if (values.repetidos && (values.hazlo || values.deshacer)) throw new Error('--repetidos va solo');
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
  if (orden.deshacer) {
    contar(await deshacer(orden.carpeta));
    process.exit();
  }
  if (orden.repetidos) {
    const grupos = await repetidos(orden.carpeta);
    console.log(grupos.length ? grupos.map((g) => g.join('\n')).join('\n\n') : 'No hay repetidos');
    process.exit();
  }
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
