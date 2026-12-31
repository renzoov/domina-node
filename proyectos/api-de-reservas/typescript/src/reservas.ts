// Las reglas del restaurante y las consultas. Aquí no hay peticiones ni respuestas.
import pg from 'pg';
import type { Persona } from './personas.ts';

export class ErrorApi extends Error {
  estado: number;
  codigo: string;
  constructor(estado: number, codigo: string, mensaje: string) {
    super(mensaje);
    this.estado = estado;
    this.codigo = codigo;
  }
}

export interface Mesa { id: number; sillas: number }
/** Cuándo y para cuántas personas. `inicio` es la hora del restaurante: 2026-03-10T21:00:00 */
export interface Hueco { inicio: string; personas: number }
export interface Reserva {
  id: number;
  mesa: number;
  personas: number;
  estado: 'activa' | 'cancelada';
  dia: string;
  hora: string;
  hasta: string;
  de: string;
}
/** Vale una conexión suelta o el grupo entero: a las consultas les da igual. */
type Base = Pick<pg.Pool, 'query'>;

const DURA = '90 minutes';

/** Las mesas libres en ese momento donde caben, primero la más pequeña. */
export async function libres(db: Base, { inicio, personas }: Hueco): Promise<Mesa[]> {
  const { rows } = await db.query<Mesa>(`
    SELECT m.id, m.sillas FROM mesas m
    WHERE m.sillas >= $2 AND NOT EXISTS (
      SELECT 1 FROM reservas r WHERE r.mesa = m.id AND r.estado = 'activa'
        AND r.inicio < $1::timestamp + interval '${DURA}' AND r.fin > $1::timestamp)
    ORDER BY m.sillas, m.id`, [inicio, personas]);
  return rows;
}

const CAMPOS = `r.id, r.mesa, r.personas, r.estado, to_char(r.inicio, 'YYYY-MM-DD') AS dia,
  to_char(r.inicio, 'HH24:MI') AS hora, to_char(r.fin, 'HH24:MI') AS hasta`;

/** Una reserva. Un cliente solo ve las suyas: las demás, para él, no existen. */
export async function verUna(db: Base, id: number | string, quien: Persona): Promise<Reserva> {
  const r = (await db.query<Reserva>(`SELECT ${CAMPOS}, p.nombre AS de FROM reservas r JOIN personas p ON p.id = r.persona
    WHERE r.id = $1 AND ($2 OR r.persona = $3)`, [id, quien.rol === 'sala', quien.id])).rows[0];
  if (!r) throw new ErrorApi(404, 'no_existe', 'Esa reserva no existe');
  return r;
}

export async function listar(db: Base, quien: Persona, dia?: string): Promise<Reserva[]> {
  return (await db.query<Reserva>(`SELECT ${CAMPOS}, p.nombre AS de FROM reservas r JOIN personas p ON p.id = r.persona
    WHERE ($1 OR r.persona = $2) AND ($3::date IS NULL OR r.inicio::date = $3)
    ORDER BY r.inicio, r.id`, [quien.rol === 'sala', quien.id, dia ?? null])).rows;
}

// Lo que se atrapa es unknown: antes de mirar su código hay que saber que es un error de PostgreSQL
const choca = (error: unknown) => error instanceof pg.DatabaseError && error.code === '23P01';

/** Prueba las mesas libres una a una. Si alguien se adelanta en una, pasa a la siguiente.
    FOR NO KEY UPDATE pone en fila a quienes quieren la misma mesa: sin fila, se esperan unos a otros. */
export async function reservar(db: Base, { inicio, personas }: Hueco, quien: Persona): Promise<Reserva> {
  for (const mesa of await libres(db, { inicio, personas })) {
    try {
      const { rows: [nueva] } = await db.query<{ id: number }>(`INSERT INTO reservas (mesa, persona, personas, inicio, fin)
        SELECT id, $2, $3, $4, $4::timestamp + interval '${DURA}' FROM mesas WHERE id = $1
        FOR NO KEY UPDATE RETURNING id`, [mesa.id, quien.id, personas, inicio]);
      if (nueva) return await verUna(db, nueva.id, quien);
    } catch (error) {
      if (!choca(error)) throw error;
    }
  }
  throw new ErrorApi(409, 'completo', 'No queda ninguna mesa a esa hora');
}

/** Un cliente puede cancelar hasta dos horas antes. La sala, siempre. */
export async function cancelar(db: Base, id: number | string, quien: Persona, ahora: string): Promise<void> {
  await verUna(db, id, quien);
  const { rowCount } = await db.query(`UPDATE reservas SET estado = 'cancelada'
    WHERE id = $1 AND estado = 'activa' AND ($2 OR inicio >= $3::timestamp + interval '2 hours')`, [id, quien.rol === 'sala', ahora]);
  if (!rowCount && (await verUna(db, id, quien)).estado === 'activa') {
    throw new ErrorApi(409, 'tarde', 'Faltan menos de dos horas: llama al restaurante');
  }
}

/** Cambia el día, la hora o las personas. Si no hay sitio, la reserva se queda como estaba. */
export async function mover(db: pg.Pool, id: number | string, cambios: Hueco, quien: Persona): Promise<Reserva> {
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    await c.query('SELECT 1 FROM reservas WHERE id = $1 FOR UPDATE', [id]);      // nadie más la toca mientras tanto
    const antes = await verUna(c, id, quien);
    if (antes.estado !== 'activa') throw new ErrorApi(409, 'cancelada', 'Esa reserva está cancelada');
    // La propia reserva no estorba: se puede mover media hora en la misma mesa
    await c.query("UPDATE reservas SET estado = 'cancelada' WHERE id = $1", [id]);
    for (const mesa of await libres(c, cambios)) {
      await c.query('SAVEPOINT intento');                                       // un choque no puede estropear la transacción
      try {
        await c.query('SELECT 1 FROM mesas WHERE id = $1 FOR NO KEY UPDATE', [mesa.id]);   // a la fila de esta mesa
        await c.query(`UPDATE reservas SET estado = 'activa', mesa = $2, personas = $3,
          inicio = $4, fin = $4::timestamp + interval '${DURA}' WHERE id = $1`,
        [id, mesa.id, cambios.personas, cambios.inicio]);
        await c.query('COMMIT');
        return await verUna(c, id, quien);
      } catch (error) {
        if (!choca(error)) throw error;
        await c.query('ROLLBACK TO intento');
      }
    }
    throw new ErrorApi(409, 'completo', 'No queda ninguna mesa a esa hora');
  } catch (error) {
    await c.query('ROLLBACK');
    throw error;
  } finally {
    c.release();
  }
}
