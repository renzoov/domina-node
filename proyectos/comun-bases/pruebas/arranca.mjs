// «npm start»: enciende las bases de datos que usa el proyecto, con sus datos en la carpeta datos/, y después tu programa.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
const env = { ...process.env }, apagan = [];
for (const [archivo, variable] of [['postgres', 'DATABASE_URL'], ['mongo', 'MONGODB_URI'], ['redis', 'REDIS_URL']]) {
  if (env[variable] || !existsSync(new URL(`${archivo}.mjs`, import.meta.url))) continue;
  console.log(`Enciendo ${archivo}… La primera vez tarda un poco.`);
  const { enciende } = await import(`./${archivo}.mjs`), b = await enciende({ carpeta: `datos/${archivo}` }); env[variable] = b.url; apagan.push(b.apaga);
}
const p = spawn(process.execPath, process.argv.slice(2), { stdio: 'inherit', env });
let ya = false; const fin = async (codigo) => { if (ya) return; ya = true; p.kill(); for (const f of apagan) await f(); process.exitCode = codigo ?? 0; setTimeout(() => { process.removeAllListeners('exit'); process.exit(); }, 500).unref(); };
p.on('exit', fin); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => fin(0));
