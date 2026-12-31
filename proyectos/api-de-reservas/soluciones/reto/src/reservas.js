// Las reglas del restaurante y las consultas. Aquí no hay peticiones ni respuestas.
export class ErrorApi extends Error {
  constructor(estado, codigo, mensaje) { super(mensaje); Object.assign(this, { estado, codigo }); }
}

const DURA = '90 minutes';

/** Las mesas libres en ese momento donde caben, primero la más pequeña. */
export async function libres(db, { inicio, personas }) {
  const { rows } = await db.query(`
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
export async function verUna(db, id, quien) {
  const r = (await db.query(`SELECT ${CAMPOS}, p.nombre AS de FROM reservas r JOIN personas p ON p.id = r.persona
    WHERE r.id = $1 AND ($2 OR r.persona = $3)`, [id, quien.rol === 'sala', quien.id])).rows[0];
  if (!r) throw new ErrorApi(404, 'no_existe', 'Esa reserva no existe');
  return r;
}

export async function listar(db, quien, dia) {
  return (await db.query(`SELECT ${CAMPOS}, p.nombre AS de FROM reservas r JOIN personas p ON p.id = r.persona
    WHERE ($1 OR r.persona = $2) AND ($3::date IS NULL OR r.inicio::date = $3)
    ORDER BY r.inicio, r.id`, [quien.rol === 'sala', quien.id, dia ?? null])).rows;
}

const CHOCA = '23P01';                       // el código de PostgreSQL para una exclusión

/** Prueba las mesas libres una a una. Si alguien se adelanta en una, pasa a la siguiente.
    FOR NO KEY UPDATE pone en fila a quienes quieren la misma mesa: sin fila, se esperan unos a otros. */
export async function reservar(db, { inicio, personas }, quien) {
  for (const mesa of await libres(db, { inicio, personas })) {
    try {
      const { rows } = await db.query(`INSERT INTO reservas (mesa, persona, personas, inicio, fin)
        SELECT id, $2, $3, $4, $4::timestamp + interval '${DURA}' FROM mesas WHERE id = $1
        FOR NO KEY UPDATE RETURNING id`, [mesa.id, quien.id, personas, inicio]);
      return await verUna(db, rows[0].id, quien);
    } catch (error) {
      if (error.code !== CHOCA) throw error;
    }
  }
  throw new ErrorApi(409, 'completo', 'No queda ninguna mesa a esa hora');
}

/** Se apunta a la lista. Devuelve su puesto entre quienes esperan esa hora. */
export async function esperar(db, { inicio, personas }, quien) {
  if ((await libres(db, { inicio, personas })).length) {
    throw new ErrorApi(409, 'hay_mesa', 'Queda una mesa: resérvala');
  }
  const { rows: [{ id }] } = await db.query('INSERT INTO espera (persona, personas, inicio) VALUES ($1, $2, $3) RETURNING id', [quien.id, personas, inicio]);
  const { rows } = await db.query('SELECT count(*)::int AS puesto FROM espera WHERE inicio = $1 AND id <= $2', [inicio, id]);
  return rows[0];
}

/** Da las mesas que hayan quedado libres a quien espera, por orden. */
async function repartir(db, ahora) {
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    await c.query('SELECT pg_advisory_xact_lock(7202)');                        // un reparto detrás de otro
    const { rows } = await c.query('SELECT * FROM espera WHERE inicio > $1 ORDER BY id', [ahora]);
    for (const e of rows) {
      for (const mesa of await libres(c, e)) {
        await c.query('SAVEPOINT intento');
        try {
          await c.query(`INSERT INTO reservas (mesa, persona, personas, inicio, fin)
            SELECT id, $2, $3, $4, $4::timestamp + interval '${DURA}' FROM mesas WHERE id = $1
            FOR NO KEY UPDATE`, [mesa.id, e.persona, e.personas, e.inicio]);
          await c.query('DELETE FROM espera WHERE id = $1', [e.id]);
          break;
        } catch (error) {
          if (error.code !== CHOCA) throw error;
          await c.query('ROLLBACK TO intento');
        }
      }
    }
    await c.query('COMMIT');
  } catch (error) {
    await c.query('ROLLBACK');
    throw error;
  } finally {
    c.release();
  }
}

/** Un cliente puede cancelar hasta dos horas antes. La sala, siempre. */
export async function cancelar(db, id, quien, ahora) {
  await verUna(db, id, quien);
  const { rowCount } = await db.query(`UPDATE reservas SET estado = 'cancelada'
    WHERE id = $1 AND estado = 'activa' AND ($2 OR inicio >= $3::timestamp + interval '2 hours')`, [id, quien.rol === 'sala', ahora]);
  if (!rowCount && (await verUna(db, id, quien)).estado === 'activa') {
    throw new ErrorApi(409, 'tarde', 'Faltan menos de dos horas: llama al restaurante');
  }
  if (rowCount) await repartir(db, ahora);
}

/** Cambia el día, la hora o las personas. Si no hay sitio, la reserva se queda como estaba. */
export async function mover(db, id, cambios, quien) {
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
        if (error.code !== CHOCA) throw error;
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
