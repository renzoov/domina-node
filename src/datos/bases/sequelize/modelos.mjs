import { DataTypes, Sequelize } from 'sequelize';

export const db = new Sequelize(process.env.DATABASE_URL, {
  // Enseña cada consulta; el identificador de cada transacción cambia siempre, así que se acorta
  logging: (texto) => console.log(texto.replace(/^Executing \((.*?)\)/, (_, x) => (x === 'default' ? 'SQL' : 'SQL (tx)'))),
  define: { timestamps: false, underscored: true },
});

export const Persona = db.define('Persona', {
  nombre: { type: DataTypes.TEXT, allowNull: false },
  correo: { type: DataTypes.TEXT, allowNull: false, unique: true },
}, { tableName: 'personas' });

export const Nota = db.define('Nota', {
  texto: { type: DataTypes.TEXT, allowNull: false },
  hecha: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  creada: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, { tableName: 'notas' });

export const Etiqueta = db.define('Etiqueta', {
  nombre: { type: DataTypes.TEXT, allowNull: false, unique: true },
}, { tableName: 'etiquetas' });

Persona.hasMany(Nota, { as: 'notas', foreignKey: 'personaId' });
Nota.belongsTo(Persona, { as: 'persona', foreignKey: 'personaId' });
Nota.belongsToMany(Etiqueta, { as: 'etiquetas', through: 'notas_etiquetas', foreignKey: 'notaId', otherKey: 'etiquetaId' });
Etiqueta.belongsToMany(Nota, { as: 'notas', through: 'notas_etiquetas', foreignKey: 'etiquetaId', otherKey: 'notaId' });
