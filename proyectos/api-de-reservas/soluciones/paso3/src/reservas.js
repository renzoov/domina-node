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

export async function verUna(db, id) {
  return (await db.query(`SELECT ${CAMPOS} FROM reservas r WHERE r.id = $1`, [id])).rows[0];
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
      return await verUna(db, rows[0].id);
    } catch (error) {
      if (error.code !== CHOCA) throw error;
    }
  }
  throw new ErrorApi(409, 'completo', 'No queda ninguna mesa a esa hora');
}
