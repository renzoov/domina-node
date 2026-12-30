// Las órdenes de Prisma para tus modelos: npm run prisma -- contract emit
// Son las mismas que «npx prisma …», sin descargar la parte que habla con su nube (unos 300 MB).
import { existsSync, readFileSync, readdirSync } from 'node:fs';

process.env.DO_NOT_TRACK ??= '1';
const args = process.argv.slice(2);
if (args[0] === 'migration' && args[1] === 'plan' && !args.includes('--from') && existsSync('migrations/app')) {
  // Cada migración parte de la última que haya en la carpeta
  const cuando = (d) => JSON.parse(readFileSync(`migrations/app/${d}/migration.json`, 'utf8')).createdAt;
  const ultima = readdirSync('migrations/app').sort((a, b) => (cuando(a) < cuando(b) ? -1 : 1)).at(-1);
  if (ultima) process.argv.push('--from', ultima);
}
const { runOrmBin } = await import('@prisma/orm-toolchain/cli');
await runOrmBin();
