// Quién llama. Cada persona tiene un token, y en la base solo se guarda su huella.
import { createHash } from 'node:crypto';

export const huella = (token) => createHash('sha256').update(token).digest('hex');

/** Tres personas de ejemplo. Sus tokens: ana-secreto, luis-secreto y sala-secreto. */
export async function estrenar(db) {
  for (const [nombre, rol] of [['ana', 'cliente'], ['luis', 'cliente'], ['sala', 'sala']]) {
    await db.query('INSERT INTO personas (nombre, rol, huella) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [nombre, rol, huella(`${nombre}-secreto`)]);
  }
}

/** La persona del token «Authorization: Bearer …», o undefined. */
export async function quienEs(db, cabecera = '') {
  const token = /^Bearer ([\w-]+)$/.exec(cabecera)?.[1];
  if (!token) return undefined;
  return (await db.query('SELECT id, nombre, rol FROM personas WHERE huella = $1', [huella(token)])).rows[0];
}
