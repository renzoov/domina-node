// Las reglas del restaurante y las consultas. Aquí no hay peticiones ni respuestas.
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
