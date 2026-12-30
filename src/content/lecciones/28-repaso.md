---
minutos: 15
intro: 'Con esto puedes entrar en un proyecto de hace seis años sin perderte. Cuatro preguntas y el panel de siempre, a la manera de Sequelize.'
resumen: 'Repaso de Sequelize 6 en Node.js: modelos, consultas, asociaciones, include, hooks, migraciones y transacciones, con un reto: un panel con filtros.'
ejercicios:
  - id: fuera
    tipo: elige
    enunciado: 'En los registros, dentro de una transacción, lees `Executing (default): INSERT…`. ¿Qué significa?'
    opciones: ['Todo va bien', 'Esa consulta va **fuera** de la transacción', 'Se usó un valor por defecto']
    correcta: 1
    bien: 'Le falta `{ transaction }`. Las de dentro llevan un identificador largo.'
    mal: 'Las de dentro no dicen `default`.'
  - id: lado
    tipo: elige
    enunciado: 'La tabla `pagos` tiene `pedido_id`. ¿Qué va en el modelo `Pago`?'
    opciones: ['`Pago.belongsTo(Pedido)`', '`Pago.hasOne(Pedido)`', '`Pago.belongsToMany(Pedido)`']
    correcta: 0
    bien: 'La columna está en su tabla: pertenece.'
    mal: '¿Dónde está la columna?'
  - id: gancho
    tipo: elige
    enunciado: '¿Cuál se salta un `beforeSave`?'
    opciones: ['`nota.update({…})`', '`Nota.update({…}, { where })`', '`Nota.create({…})`']
    correcta: 1
    bien: 'No hay instancia. Con `individualHooks: true`, sí.'
    mal: 'Fíjate en la mayúscula: ¿fila o tabla?'
  - id: cuenta
    tipo: elige
    enunciado: 'La paginación dice «5 notas», y hay 4. Usas `findAndCountAll` con `include`. ¿Qué falta?'
    opciones: ['`distinct: true`', '`raw: true`', '`required: false`']
    correcta: 0
    bien: 'Sin él cuenta filas unidas, no notas.'
    mal: 'La nota con dos etiquetas cuenta dos veces.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** `panel({ hecha, etiqueta, pagina })`: notas con `id`, `texto`, `persona` (nombre) y `etiquetas` (**todas** las suyas, alfabéticas). Filtros opcionales por `hecha` y por nombre de `etiqueta`. Por `id`, de dos en dos. Devuelve `{ total, notas }`.'
    base: sequelize
    inicio: |
      import { Op, literal } from 'sequelize';
      import { db, Nota } from './modelos.mjs';

      async function panel({ hecha, etiqueta, pagina = 1 } = {}) {
        const { count, rows } = await Nota.findAndCountAll({ order: ['id'] });
        return { total: count, notas: rows };
      }
    solucion: |
      import { Op, literal } from 'sequelize';
      import { db, Nota } from './modelos.mjs';

      async function panel({ hecha, etiqueta, pagina = 1 } = {}) {
        const where = {};
        if (hecha !== undefined) where.hecha = hecha;
        if (etiqueta) where.id = { [Op.in]: literal(`(SELECT ne.nota_id FROM notas_etiquetas ne
          JOIN etiquetas e ON e.id = ne.etiqueta_id WHERE e.nombre = ${db.escape(etiqueta)})`) };
        const { count, rows } = await Nota.findAndCountAll({
          attributes: ['id', 'texto'], where, distinct: true, order: ['id'], limit: 2, offset: (pagina - 1) * 2,
          include: [
            { association: 'persona', attributes: ['nombre'] },
            { association: 'etiquetas', attributes: ['nombre'], through: { attributes: [] } },
          ],
        });
        return { total: count, notas: rows.map((n) => ({
          id: n.id, texto: n.texto, persona: n.persona?.nombre ?? null, etiquetas: n.etiquetas.map((e) => e.nombre).sort(),
        })) };
      }
    prueba: |
      const log = console.log; let veces = 0; console.log = (...a) => (String(a[0]).startsWith('SQL') ? veces++ : log(...a));
      const ver = async (f) => { const r = await panel(f); console.log(r.total, r.notas.map((n) => `${n.id} ${n.persona} [${n.etiquetas}]`)); };
      await ver();
      await ver({ etiqueta: 'casa', pagina: 2 });
      await ver({ hecha: false, etiqueta: 'casa' });
      await ver({ etiqueta: "o'clock" });
      console.log(veces, 'consultas');
      await db.close();
    salida: |-
      4 [ '1 Ana [casa]', '2 Ana [casa,urgente]' ]
      3 [ '3 Luis [casa]' ]
      2 [ '2 Ana [casa,urgente]', '3 Luis [casa]' ]
      0 []
      8 consultas
    pistas: ['`findAndCountAll` con `distinct: true`, y dos `include`.', 'Para la etiqueta, una subconsulta: `where.id = { [Op.in]: literal(`(SELECT … )`) }`.', 'Dentro de `literal`, el nombre pasa por `db.escape(etiqueta)`. La prueba lleva un apóstrofo a propósito.']
    bien: 'Aquí se ve la edad de Sequelize: filtrar por una relación, con límite, pide SQL a mano.'
---
## Lo que ya sabes

- Modelo es la tabla; instancia, la fila. Cambiar no guarda: `save()`.
- `tableName`, `underscored` y `logging: false`, desde el primer día.
- `belongsTo` si la columna está en mi tabla. Los dos lados, con `as` y `foreignKey`.
- Un `where` dentro de `include` quita filas de fuera.
- `Nota.update` y `bulkCreate` se saltan los ganchos de fila.
- Modelo y migración se escriben por separado.
- `{ transaction }` en **cada** llamada.

## El reto

El quinto ejercicio: el mismo panel que hiciste con Prisma y con Drizzle. Fíjate en qué parte se ha vuelto incómoda.

## Llévalo más lejos

1. Cambia el `literal` por dos consultas: primero los `id`, y después las notas. ¿Cuál lees mejor?
2. Pon `separate: true`… en `etiquetas` no se puede. ¿Por qué?
3. Añade `paranoid: true` a un modelo de prueba y mira cómo cambian sus consultas.

## En resumen

Sequelize es cómodo para lo sencillo y áspero en lo complicado. Lo importante es reconocer sus costumbres, porque vas a encontrártelas.

Ahora, otro clásico, que acaba de cumplir por fin su versión 1: TypeORM, donde las tablas son clases con decoradores.
