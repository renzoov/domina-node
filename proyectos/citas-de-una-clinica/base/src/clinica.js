// Todo lo que se puede hacer con las citas. Cada función recibe primero lo que devuelve abrir().
import { Op } from 'sequelize';

const elDia = (dia) => { const desde = new Date(`${dia}T00:00:00Z`); return { [Op.gte]: desde, [Op.lt]: new Date(+desde + 86_400_000) }; };

/** La agenda de un día. Funciona… y con cien citas hace doscientas una consultas. */
export async function agenda(m, dia) {
  const citas = await m.Cita.findAll({ where: { inicio: elDia(dia), estado: { [Op.ne]: 'cancelada' } }, order: ['inicio', 'id'] });
  const lista = [];
  for (const cita of citas) {
    const medico = await cita.getMedico(), paciente = await cita.getPaciente();
    lista.push({ id: cita.id, hora: cita.inicio.toISOString().slice(11, 16), medico: medico.nombre, paciente: paciente.nombre, estado: cita.estado });
  }
  return lista;
}
