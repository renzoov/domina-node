// Lo que hace cada hilo: espera un encargo, lo cumple y contesta.
import { parentPort } from 'node:worker_threads';
import { hacerMiniatura } from './miniatura.js';

parentPort.on('message', async ({ de, a, ancho }) => {
  try {
    await hacerMiniatura(de, a, ancho);
    parentPort.postMessage({ bien: true });
  } catch (error) {
    parentPort.postMessage({ bien: false, motivo: error.message });
  }
});
