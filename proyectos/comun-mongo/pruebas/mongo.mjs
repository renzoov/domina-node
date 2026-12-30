// Un MongoDB de verdad. La primera vez lo descarga (unos cientos de MB) y lo guarda para siempre. No usa el puerto 27017.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { MongoClient } from 'mongodb';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
export async function enciende({ carpeta } = {}) {
  if (carpeta) mkdirSync(resolve(carpeta), { recursive: true });
  const s = await MongoMemoryReplSet.create({ binary: { version: '8.0.17' }, replSet: { count: 1, storageEngine: 'wiredTiger' }, ...(carpeta && { instanceOpts: [{ dbPath: resolve(carpeta), storageEngine: 'wiredTiger' }] }) });
  return { url: s.getUri(), apaga: () => s.stop({ doCleanup: !carpeta }) };
}
let servidor, cuenta = 0;
const elServidor = () => (servidor ??= process.env.DOMINA_MONGO ? Promise.resolve({ url: process.env.DOMINA_MONGO }) : (async () => { const s = await enciende(); (globalThis.alTerminar ??= []).push(s.apaga); return s; })());
/** Una base vacía, solo para una comprobación. Se borra al terminar. */
export async function conMongo(usa) {
  const { url } = await elServidor(), nombre = `prueba_${process.pid}_${++cuenta}`, suya = new URL(url); suya.pathname = `/${nombre}`; const cliente = await new MongoClient(url).connect();
  try { return await usa({ url: suya.href, db: cliente.db(nombre) }); } finally { await cliente.db(nombre).dropDatabase().catch(() => {}); await cliente.close(); }
}
