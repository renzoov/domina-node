---
minutos: 15
intro: 'Un contrato, un cliente que no te deja borrar todo por descuido, y migraciones que preguntan. Compruébalo con cuatro preguntas y un reto.'
resumen: 'Repaso de Prisma 8 en Node.js: contrato, consultas, relaciones, migraciones, transacciones y SQL a mano, con un reto: un panel en una consulta.'
ejercicios:
  - id: emitir
    tipo: elige
    enunciado: 'Editas `contract.prisma` y `migration plan` dice que no hay cambios. ¿Qué falta?'
    opciones: ['`prisma contract emit`', '`prisma db update`', 'Reiniciar el servidor']
    correcta: 0
    bien: 'El plan compara `contract.json`.'
    mal: 'El plan no lee el archivo que acabas de editar.'
  - id: obligatorio
    tipo: elige
    enunciado: 'Un filtro obligatorio llega como `undefined`. ¿Dónde se convierte en una fuga de datos?'
    opciones: ['En `.where({ clienteId })`', 'En `.with(optionalFilters({ clienteId }))`', 'En los dos']
    correcta: 1
    bien: '`where` se niega. `optionalFilters` lo quita, como le pediste.'
    mal: '¿Cuál de las dos está hecha para saltarse lo que falta?'
  - id: dentro
    tipo: elige
    enunciado: '`Persona.include(''notas'', (n) => n.where({ hecha: true })).all()`. ¿Quién sale?'
    opciones: ['Solo quien tiene notas hechas', 'Todas las personas', 'Solo las notas hechas']
    correcta: 1
    bien: 'Con su lista filtrada, que puede estar vacía.'
    mal: '¿Sobre qué actúa ese `where`?'
  - id: intencion
    tipo: elige
    enunciado: 'Prisma se niega a planear y ofrece `--rename` o `--delete`. Los datos te importan. ¿Cuál?'
    opciones: ['`--rename`', '`--delete`', 'Da igual']
    correcta: 0
    bien: 'Un `RENAME COLUMN`, sin perder nada.'
    mal: 'Una de las dos borra la columna.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** `panel({ hecha, etiqueta, pagina })`: notas con `id`, `texto`, `persona` (solo `nombre`) y `etiquetas` (solo `nombre`, alfabético), filtradas por `hecha` y por el nombre de una `etiqueta`, ambos opcionales. Por `id`, de dos en dos (`pagina` desde 1). Devuelve `{ total, notas }`, donde `total` cuenta todas las que cumplen.'
    base: prisma
    inicio: |
      import { db } from './prisma/db.mjs';
      import { optionalFilters } from '@prisma/orm-postgres/orm-client';
      const { Nota } = db.orm.public;

      async function panel({ hecha, etiqueta, pagina = 1 } = {}) {
        const notas = await Nota.select('id', 'texto').all();
        return { total: notas.length, notas };
      }
    solucion: |
      import { db } from './prisma/db.mjs';
      import { optionalFilters } from '@prisma/orm-postgres/orm-client';
      const { Nota } = db.orm.public;

      async function panel({ hecha, etiqueta, pagina = 1 } = {}) {
        const filtradas = Nota
          .with(optionalFilters({ hecha }))
          .with((q) => etiqueta && q.where((n) => n.etiquetas.some({ nombre: etiqueta })));
        const { total } = await filtradas.aggregate((a) => ({ total: a.count() }));
        const notas = await filtradas.select('id', 'texto')
          .include('persona', (p) => p.select('nombre'))
          .include('etiquetas', (e) => e.select('nombre').orderBy((x) => x.nombre.asc()))
          .orderBy((n) => n.id.asc()).limit(2).offset((pagina - 1) * 2).all();
        return { total, notas };
      }
    prueba: |
      const log = console.log; let veces = 0; console.log = (...a) => (a[0] === 'SQL:' ? veces++ : log(...a));
      const ver = async (f) => { const { total, notas } = await panel(f); console.log(total, notas.map((n) => `${n.id} ${n.persona.nombre} [${n.etiquetas.map((e) => e.nombre)}]`)); };
      await ver();
      await ver({ etiqueta: 'casa', pagina: 2 });
      await ver({ hecha: false, etiqueta: 'casa' });
      await ver({ etiqueta: 'nada' });
      console.log(veces, 'consultas');
      await db.close();
    salida: |-
      4 [ '1 Ana [casa]', '2 Ana [casa,urgente]' ]
      3 [ '3 Luis [casa]' ]
      2 [ '2 Ana [casa,urgente]', '3 Luis [casa]' ]
      0 []
      8 consultas
    pistas: ['Guarda primero la consulta filtrada en una variable. Cada llamada devuelve una nueva, así que puedes partir de ella dos veces.', 'La etiqueta: `.with((q) => etiqueta && q.where((n) => n.etiquetas.some({ nombre: etiqueta })))`.', 'Dos `include`, cada uno con su `select`. Para la página, `.limit(2).offset((pagina - 1) * 2)`.']
    bien: 'Cuatro tablas y dos consultas por pantalla. Compáralo con tu versión de Knex.'
---
## Lo que ya sabes

- **Contrato → `emit` → cliente y tipos.** Se edita solo el primero.
- `first`, `all`, `create`, `updateFirst`, `deleteFirst` y sus parientes que cuentan.
- Lo obligatorio en `where`; lo opcional en `with`.
- `some`, `none` y `every` cruzan relaciones; `include` las trae en una consulta.
- `migration plan` **pregunta** antes de perder datos.
- `db.transaction`, y dentro, `tx`.
- `db.raw.sql` para todo lo demás.

## El reto

El quinto ejercicio: el panel de notas, con filtros, relaciones y total. Es el mismo listado que hiciste con Knex, y ahora trae cuatro tablas.

## Llévalo más lejos

1. Cambia el `offset` por un cursor.
2. Añade el orden elegido por el usuario, con `orderByField`.
3. Conviértelo en una ruta de Express, con sus pruebas aisladas.

## En resumen

Prisma es el camino más guiado: decide por ti, y te protege de los descuidos más caros. A cambio, aprendes **su** lenguaje.

En la próxima sección, lo contrario: Drizzle, que se parece todo lo posible a SQL.
