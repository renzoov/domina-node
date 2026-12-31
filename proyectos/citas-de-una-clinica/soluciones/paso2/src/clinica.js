// Todo lo que se puede hacer con las citas. Cada función recibe primero lo que devuelve abrir().
import { Op } from 'sequelize';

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
