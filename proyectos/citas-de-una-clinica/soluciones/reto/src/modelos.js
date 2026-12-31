// Los modelos de las tablas de tablas.sql. abrir(url) devuelve { db, Medico, Paciente… }
import { DataTypes, Sequelize } from 'sequelize';

export function abrir(url) {
  const db = new Sequelize(url, {
    logging: false,
    pool: { max: 10 },
    define: { timestamps: false, underscored: true },          // estas tablas no tienen createdAt, y usan medico_id
  });
  // Uno nuevo cada vez: Sequelize escribe dentro del objeto que le das, y compartirlo mezcla las columnas
  const texto = () => ({ type: DataTypes.TEXT, allowNull: false });

  const Medico = db.define('Medico', {
    nombre: texto(), especialidad: texto(),
    activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  }, { tableName: 'medicos' });
  const Paciente = db.define('Paciente', {
    nombre: texto(), notaPrivada: DataTypes.TEXT,
    correo: { ...texto(), unique: true, validate: { isEmail: { msg: 'el correo no vale' } } },
  }, {
    tableName: 'pacientes',
    defaultScope: { attributes: { exclude: ['notaPrivada'] } },  // quien la quiera, que la pida
    scopes: { completo: {} },
  });
  const Cita = db.define('Cita', {
    inicio: {
      type: DataTypes.DATE, allowNull: false,
      validate: {
        enHorario(v) {
          const hora = new Date(v).toISOString().slice(11, 19);
          if (!HORAS.includes(hora)) throw new Error('a esa hora no se atiende');
        },
      },
    },
    motivo: DataTypes.TEXT,
    estado: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'pedida' },
  }, { tableName: 'citas' });
  const Historial = db.define('Historial', { de: DataTypes.TEXT, a: texto(), cuando: DataTypes.DATE }, { tableName: 'historial' });

  Medico.hasMany(Cita, { as: 'citas', foreignKey: 'medicoId' });
  Cita.belongsTo(Medico, { as: 'medico', foreignKey: 'medicoId' });
  Paciente.hasMany(Cita, { as: 'citas', foreignKey: 'pacienteId' });
  Cita.belongsTo(Paciente, { as: 'paciente', foreignKey: 'pacienteId' });
  Cita.hasMany(Historial, { as: 'historial', foreignKey: 'citaId' });

  // Cada cambio de estado queda apuntado, y en la misma transacción que el cambio
  const apunta = (cita, { transaction }, de, a = cita.estado) => Historial.create(
    { citaId: cita.id, de, a, cuando: new Date() }, { transaction });
  const momento = (fecha) => fecha.toISOString().slice(0, 16).replace('T', ' ');
  Cita.addHook('afterCreate', (cita, opciones) => apunta(cita, opciones, null));
  Cita.addHook('afterUpdate', async (cita, opciones) => {
    if (cita.changed('inicio')) await apunta(cita, opciones, momento(cita.previous('inicio')), momento(cita.inicio));
    if (cita.changed('estado')) return apunta(cita, opciones, cita.previous('estado'));
  });
  return { db, Medico, Paciente, Cita, Historial };
}

// De 9:00 a 13:30, cada media hora. Las horas, en UTC, como en la base
export const HORAS = Array.from({ length: 10 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}:00`);
