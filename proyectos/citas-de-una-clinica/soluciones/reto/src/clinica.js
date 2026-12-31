// Todo lo que se puede hacer con las citas. Cada función recibe primero lo que devuelve abrir().
import { ForeignKeyConstraintError, Op, UniqueConstraintError, col, fn, literal } from 'sequelize';
import { HORAS } from './modelos.js';
export class Ocupada extends Error {}
export class NoExiste extends Error {}
export class NoSePuede extends Error {}

const elDia = (dia) => { const desde = new Date(`${dia}T00:00:00Z`); return { [Op.gte]: desde, [Op.lt]: new Date(+desde + 86_400_000) }; };

/** La agenda de un día, en una sola consulta. */
export async function agenda(m, dia) {
  const citas = await m.Cita.findAll({
    attributes: ['id', 'inicio', 'estado'],
    where: { inicio: elDia(dia), estado: { [Op.ne]: 'cancelada' } }, order: ['inicio', 'id'],
    include: [
      { association: 'medico', attributes: ['nombre'] },
      { association: 'paciente', attributes: ['nombre'] },
    ],
  });
  return citas.map((c) => ({
    id: c.id, hora: c.inicio.toISOString().slice(11, 16),
    medico: c.medico.nombre, paciente: c.paciente.nombre, estado: c.estado,
  }));
}

/** Los médicos en activo, con sus citas de ese día (o ninguna). */
export async function porMedico(m, dia) {
  const medicos = await m.Medico.findAll({
    attributes: ['id', 'nombre'], where: { activo: true }, order: ['nombre', [{ model: m.Cita, as: 'citas' }, 'inicio']],
    // Sin required: false, los médicos sin citas desaparecen
    include: {
      association: 'citas', attributes: ['inicio'], required: false,
      where: { inicio: elDia(dia), estado: { [Op.ne]: 'cancelada' } },
      include: { association: 'paciente', attributes: ['nombre'] },
    },
  });
  return medicos.map((x) => ({ medico: x.nombre, citas: x.citas.map((c) => `${c.inicio.toISOString().slice(11, 16)} ${c.paciente.nombre}`) }));
}

/** Las horas en que ese médico está libre. */
export async function libres(m, medicoId, dia) {
  const citas = await m.Cita.findAll({ attributes: ['inicio'], where: { medicoId, inicio: elDia(dia), estado: { [Op.ne]: 'cancelada' } }, raw: true });
  const ocupadas = new Set(citas.map((c) => c.inicio.toISOString().slice(11, 19)));
  return HORAS.filter((h) => !ocupadas.has(h)).map((h) => h.slice(0, 5));
}

/** Pide una cita. Si alguien se adelantó, lo dice la base. */
export async function pedir(m, { medicoId, pacienteId, dia, hora, motivo }) {
  const medico = await m.Medico.findByPk(medicoId, { attributes: ['activo'] });
  if (!medico?.activo) throw new NoExiste('Ese médico no atiende');
  try {
    // El gancho apunta en el historial con esta misma transacción
    return await m.db.transaction(async (transaction) => {
      const cita = { medicoId, pacienteId, inicio: new Date(`${dia}T${hora}:00Z`), motivo };
      return (await m.Cita.create(cita, { transaction })).id;
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw new Ocupada('Esa hora ya no está libre');
    if (error instanceof ForeignKeyConstraintError) throw new NoExiste('Ese paciente no existe');
    throw error;
  }
}

const PASOS = { pedida: ['hecha', 'cancelada', 'falta'], hecha: [], cancelada: [], falta: ['hecha'] };

/** Cambia el estado de una cita, si ese paso tiene sentido. */
export const cambiar = (m, id, estado) => m.db.transaction(async (transaction) => {
  const cita = await m.Cita.findByPk(id, { transaction, lock: true });        // dos personas a la vez: una espera
  if (!cita) throw new NoExiste('Esa cita no existe');
  if (!PASOS[cita.estado].includes(estado)) {
    throw new NoSePuede(`Una cita ${cita.estado} no puede pasar a ${estado}`);
  }
  await cita.update({ estado }, { transaction });
});

/** Lleva una cita a otro momento, con el mismo médico. */
export async function mover(m, id, { dia, hora }) {
  try {
    await m.db.transaction(async (transaction) => {
      const cita = await m.Cita.findByPk(id, { transaction, lock: true });
      if (!cita) throw new NoExiste('Esa cita no existe');
      if (cita.estado !== 'pedida') throw new NoSePuede(`Una cita ${cita.estado} no se puede mover`);
      await cita.update({ inicio: new Date(`${dia}T${hora}:00Z`) }, { transaction });
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw new Ocupada('Esa hora ya no está libre');
    throw error;
  }
}

/** Un médico se pone enfermo: se cancelan sus citas pedidas de ese día. Devuelve a quién hay que avisar. */
export const cancelarDia = (m, medicoId, dia) => m.db.transaction(async (transaction) => {
  const donde = { medicoId, inicio: elDia(dia), estado: 'pedida' };
  const citas = await m.Cita.findAll({
    where: donde, order: ['inicio'], include: { association: 'paciente', attributes: ['correo'] },
    transaction, lock: { level: transaction.LOCK.UPDATE, of: m.Cita },
  });
  // Cita.update({ … }, { where }) sería una consulta, pero no llama a los ganchos: el historial se quedaría sin saberlo
  for (const cita of citas) await cita.update({ estado: 'cancelada' }, { transaction });
  return citas.map((c) => c.paciente.correo);
});

export async function historia(m, citaId) {
  return (await m.Historial.findAll({ where: { citaId }, order: ['id'], raw: true })).map((h) => (h.de ? `${h.de} → ${h.a}` : h.a));
}

/** Por médico y mes: cuántas citas, cuántas hechas y qué parte faltó. */
export async function resumen(m, { desde, hasta }) {
  // Solo textos nuestros: nunca algo que escriba una persona
  const cuenta = (estado) => fn('SUM', literal(`CASE WHEN "Cita"."estado" = '${estado}' THEN 1 ELSE 0 END`));
  const filas = await m.Cita.findAll({
    attributes: [
      [fn('to_char', col('inicio'), 'YYYY-MM'), 'mes'], [fn('COUNT', col('Cita.id')), 'total'],
      [cuenta('hecha'), 'hechas'], [cuenta('falta'), 'faltas'],
    ],
    where: { inicio: { [Op.gte]: new Date(desde), [Op.lt]: new Date(hasta) }, estado: { [Op.ne]: 'cancelada' } },
    include: { association: 'medico', attributes: ['nombre'] },
    group: ['medico.id', 'mes'], order: [[col('medico.nombre'), 'ASC'], [col('mes'), 'ASC']], raw: true, nest: true,
  });
  // COUNT y SUM llegan como texto
  return filas.map((f) => ({ medico: f.medico.nombre, mes: f.mes, total: Number(f.total), hechas: Number(f.hechas), faltaron: `${Math.round((f.faltas / f.total) * 100)} %` }));
}

/** Pacientes que han faltado al menos `veces`, con cuántas. */
export async function faltones(m, veces = 2) {
  const filas = await m.Paciente.findAll({
    attributes: ['nombre', [fn('COUNT', col('citas.id')), 'faltas']],
    include: { association: 'citas', attributes: [], where: { estado: 'falta' } },
    group: ['Paciente.id'], having: literal(`COUNT("citas"."id") >= ${Number(veces)}`), order: [[literal('"faltas"'), 'DESC'], 'nombre'], raw: true,
  });
  return filas.map((f) => ({ nombre: f.nombre, faltas: Number(f.faltas) }));
}
