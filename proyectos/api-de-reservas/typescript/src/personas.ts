// Quién llama. Cada persona tiene un token, y en la base solo se guarda su huella.
import { createHash } from 'node:crypto';
import type { Pool } from 'pg';

export type Rol = 'cliente' | 'sala';
export interface Persona { id: number; nombre: string; rol: Rol }

export const huella = (token: string) => createHash('sha256').update(token).digest('hex');

/** Tres personas de ejemplo. Sus tokens: ana-secreto, luis-secreto y sala-secreto. */
export async function estrenar(db: Pool): Promise<void> {
  const personas: [string, Rol][] = [['ana', 'cliente'], ['luis', 'cliente'], ['sala', 'sala']];
  for (const [nombre, rol] of personas) {
    await db.query('INSERT INTO personas (nombre, rol, huella) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [nombre, rol, huella(`${nombre}-secreto`)]);
  }
}

/** La persona del token «Authorization: Bearer …», o undefined. */
export async function quienEs(db: Pool, cabecera = ''): Promise<Persona | undefined> {
  const token = /^Bearer ([\w-]+)$/.exec(cabecera)?.[1];
  if (!token) return undefined;
  return (await db.query<Persona>('SELECT id, nombre, rol FROM personas WHERE huella = $1', [huella(token)])).rows[0];
}
