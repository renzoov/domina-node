// Un hilo de mentira para las comprobaciones: suma, espera, falla o se muere. No hace falta tocarlo.
import { parentPort, threadId } from 'node:worker_threads';
parentPort.on('message', (t) => {
  if (t.muere) process.exit(1);
  if (t.gira) for (const fin = performance.now() + t.gira; performance.now() < fin;);
  parentPort.postMessage(t.falla ? { bien: false, motivo: t.falla } : { bien: true, valor: t.valor, hilo: threadId });
});
