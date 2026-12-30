---
minutos: 15
intro: 'Si sabías SQL, ya sabes Drizzle. Compruébalo con cuatro preguntas, y construye el panel de notas a tu manera.'
resumen: 'Repaso de Drizzle ORM en Node.js: tablas, consultas, filtros, relaciones, migraciones y transacciones, con un reto: un panel con filtros.'
ejercicios:
  - id: vacio
    tipo: elige
    enunciado: '¿Cuál borra toda la tabla?'
    opciones: ['`db.delete(notas).where(eq(notas.id, undefined))`', '`db.delete(notas).where(undefined)`', '`db.delete(notas).where(inArray(notas.id, []))`']
    correcta: 1
    bien: 'Un `where` vacío es como no ponerlo. Las otras dos no encuentran ninguna fila.'
    mal: 'Dos de ellas llegan a la base **con** `WHERE`.'
  - id: relaciones
    tipo: elige
    enunciado: 'Quitas `relations(notas, …)` del archivo. ¿Qué deja de funcionar?'
    opciones: ['`db.query.notas.findMany({ with: … })`', 'La clave foránea', '`leftJoin`']
    correcta: 0
    bien: 'Solo `with` las necesita. En un `leftJoin`, la condición la escribes tú.'
    mal: '¿Quién usa esa explicación?'
  - id: foto
    tipo: elige
    enunciado: '`drizzle-kit generate` compara tus tablas con…'
    opciones: ['La base de producción', 'La última foto guardada en la carpeta de migraciones', 'El último `git commit`']
    correcta: 1
    bien: 'Por eso funciona sin conexión.'
    mal: 'No necesita conectarse a nada.'
  - id: causa
    tipo: elige
    enunciado: 'Quieres responder 409 cuando se repite un correo. ¿Qué miras?'
    opciones: ['`error.cause.code === ''23505''`', '`error.message.includes(''duplicate'')`', '`error.status`']
    correcta: 0
    bien: 'Los códigos no cambian con el idioma ni con la versión.'
    mal: 'Los mensajes cambian, y este error lo envuelve Drizzle.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** `panel({ hecha, etiqueta, pagina })`: notas con `id`, `texto`, `persona` (el nombre, texto) y `etiquetas` (lista de nombres, alfabética). Filtros opcionales por `hecha` y por nombre de `etiqueta`. Por `id`, de dos en dos. Devuelve `{ total, notas }`.'
    base: drizzle
    inicio: |
      import { db, cerrar } from './db.mjs';
      import { etiquetas, notas, notasEtiquetas } from './esquema.mjs';
      import { and, eq, inArray } from 'drizzle-orm';

      async function panel({ hecha, etiqueta, pagina = 1 } = {}) {
        const filas = await db.query.notas.findMany({ orderBy: notas.id });
        return { total: filas.length, notas: filas };
      }
    solucion: |
      import { db, cerrar } from './db.mjs';
      import { etiquetas, notas, notasEtiquetas } from './esquema.mjs';
      import { and, eq, inArray } from 'drizzle-orm';

      async function panel({ hecha, etiqueta, pagina = 1 } = {}) {
        const conEtiqueta = db.select({ id: notasEtiquetas.notaId }).from(notasEtiquetas)
          .innerJoin(etiquetas, eq(etiquetas.id, notasEtiquetas.etiquetaId))
          .where(eq(etiquetas.nombre, etiqueta ?? ''));
        const filtro = and(
          hecha === undefined ? undefined : eq(notas.hecha, hecha),
          etiqueta ? inArray(notas.id, conEtiqueta) : undefined,
        );
        const total = await db.$count(notas, filtro);
        const filas = await db.query.notas.findMany({
          columns: { id: true, texto: true },
          with: {
            persona: { columns: { nombre: true } },
            etiquetas: { columns: {}, with: { etiqueta: { columns: { nombre: true } } } },
          },
          where: filtro, orderBy: notas.id, limit: 2, offset: (pagina - 1) * 2,
        });
        return { total, notas: filas.map((n) => ({
          id: n.id, texto: n.texto, persona: n.persona?.nombre ?? null,
          etiquetas: n.etiquetas.map((e) => e.etiqueta.nombre).sort(),
        })) };
      }
    prueba: |
      const log = console.log; let veces = 0; console.log = (...a) => (a[0] === 'SQL:' ? veces++ : log(...a));
      const ver = async (f) => { const r = await panel(f); console.log(r.total, r.notas.map((n) => `${n.id} ${n.persona} [${n.etiquetas}]`)); };
      await ver();
      await ver({ etiqueta: 'casa', pagina: 2 });
      await ver({ hecha: false, etiqueta: 'casa' });
      await ver({ etiqueta: 'nada' });
      console.log(veces, 'consultas');
      await cerrar();
    salida: |-
      4 [ '1 Ana [casa]', '2 Ana [casa,urgente]' ]
      3 [ '3 Luis [casa]' ]
      2 [ '2 Ana [casa,urgente]', '3 Luis [casa]' ]
      0 []
      8 consultas
    pistas: ['Construye **un** filtro con `and(…)` y úsalo en `db.$count` y en `findMany`.', 'La etiqueta: `inArray(notas.id, subconsulta)`, donde la subconsulta da los `notaId` con esa etiqueta.', 'Al final, un `map` da la forma: `n.persona?.nombre`, `n.etiquetas.map((e) => e.etiqueta.nombre).sort()`.']
    bien: 'Dos consultas por pantalla, igual que con Prisma. Aquí has escrito más, y también has decidido más.'
---
## Lo que ya sabes

- Las tablas son **variables**, y no hay nada que generar.
- `select` da filas; `db.query`, árboles. Siempre una consulta.
- `and` se salta los `undefined`. Un `where` vacío alcanza **toda** la tabla.
- `.references()` es de la base; `relations()`, de tu código.
- `drizzle-kit generate` escribe SQL que **tú lees**.
- `sql` encaja en cualquier sitio; `sql.raw`, con mucho cuidado.
- El error de verdad, en `error.cause`.

## El reto

El quinto ejercicio: el mismo panel de 26, ahora con Drizzle. Cuando lo tengas, pon los dos lado a lado. ¿Cuál lees mejor?

## Llévalo más lejos

1. Hazlo con `select` y `leftJoin`, y agrupa las etiquetas con `json_agg`.
2. Saca `conEtiqueta` a una función que reciba el nombre.
3. Escribe la prueba que asegura que nunca pasa de dos consultas.

## En resumen

Drizzle te deja el volante. Es ligero y transparente, y no te protege de ti. Encaja si en tu equipo se sabe SQL.

La próxima sección mira a los clásicos: Sequelize lleva más de quince años en proyectos de Node, y probablemente te toque mantener uno.
