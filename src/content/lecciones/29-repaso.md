---
minutos: 15
intro: 'Entidades, repositorios y tres trampas que ya no te van a pillar. Cuatro preguntas y el panel, esta vez con clases.'
resumen: 'Repaso de TypeORM 1 en Node.js: entidades, repositorios, relaciones, QueryBuilder, migraciones y transacciones, con un reto: un panel con filtros.'
ejercicios:
  - id: vacia
    tipo: elige
    enunciado: '`await notas.save({ id: 2, etiquetas: [] })`. ¿Qué pasa con las etiquetas de la nota?'
    opciones: ['Nada', 'Se quedan sin unir: la nota ya no tiene ninguna', 'Se borran de la tabla `etiquetas`']
    correcta: 1
    bien: 'Lista vacía es «ninguna». `undefined` es «no lo toques».'
    mal: '`save` deja las relaciones como se las das.'
  - id: renombra
    tipo: elige
    enunciado: 'Una migración generada tiene `DROP COLUMN "texto"` y `ADD "titulo"`. ¿Qué haces?'
    opciones: ['Aplicarla: es lo que pedí', 'Cambiarla por `RENAME COLUMN` antes de aplicarla', 'Volver a generarla']
    correcta: 1
    bien: 'Si no, se pierden todos los textos.'
    mal: '¿Qué contenía la columna que se borra?'
  - id: dentro
    tipo: elige
    enunciado: 'Dentro de `datos.transaction(async (m) => …)`, ¿cuál va por **fuera**?'
    opciones: ['`m.save(Nota, …)`', '`datos.getRepository(Nota).save(…)`', '`m.getRepository(Nota).save(…)`']
    correcta: 1
    bien: 'Otra conexión, y se confirma sola.'
    mal: 'Fíjate en cuál no menciona `m`.'
  - id: limite
    tipo: elige
    enunciado: 'QueryBuilder con `leftJoinAndSelect` y `limit(20)`. A algunas notas les faltan etiquetas. ¿Por qué?'
    opciones: ['`limit` corta filas, no notas: usa `take`', 'Falta un `await`', 'PostgreSQL va con retraso']
    correcta: 0
    bien: 'Una nota con tres etiquetas ocupa tres filas.'
    mal: '¿Cuántas filas ocupa una nota con dos etiquetas?'
  - id: reto
    tipo: funciona
    archivo: programa.ts
    enunciado: '**Reto.** `panel({ hecha, etiqueta, pagina })`: notas con `id`, `texto`, `persona` (nombre) y `etiquetas` (**todas** las suyas, alfabéticas). Filtros opcionales por `hecha` y por nombre de `etiqueta`. Por `id`, de dos en dos. Devuelve `{ total, notas }`.'
    base: typeorm
    inicio: |
      import { datos } from './datos.ts';
      import { Nota } from './entidades.ts';

      type Filtros = { hecha?: boolean; etiqueta?: string; pagina?: number };
      async function panel({ hecha, etiqueta, pagina = 1 }: Filtros = {}) {
        const [filas, total] = await datos.getRepository(Nota).findAndCount({ order: { id: 'ASC' } });
        return { total, notas: filas };
      }
    solucion: |
      import { datos } from './datos.ts';
      import { Nota } from './entidades.ts';

      type Filtros = { hecha?: boolean; etiqueta?: string; pagina?: number };
      async function panel({ hecha, etiqueta, pagina = 1 }: Filtros = {}) {
        const q = datos.getRepository(Nota).createQueryBuilder('n')
          .leftJoinAndSelect('n.persona', 'p')
          .leftJoinAndSelect('n.etiquetas', 'e')
          .orderBy('n.id').take(2).skip((pagina - 1) * 2);
        if (hecha !== undefined) q.andWhere('n.hecha = :hecha', { hecha });
        if (etiqueta) {
          const sub = q.subQuery().select('x.id').from(Nota, 'x').innerJoin('x.etiquetas', 'y').where('y.nombre = :etiqueta').getQuery();
          q.andWhere(`n.id IN ${sub}`, { etiqueta });
        }
        const [filas, total] = await q.getManyAndCount();
        return { total, notas: filas.map((n) => ({
          id: n.id, texto: n.texto, persona: n.persona?.nombre ?? null, etiquetas: n.etiquetas.map((e) => e.nombre).sort(),
        })) };
      }
    prueba: |
      const log = console.log; console.log = (...a) => a[0] === 'SQL:' || log(...a);
      const ver = async (f?: Filtros) => { const r = await panel(f); console.log(r.total, r.notas.map((n: any) => `${n.id} ${n.persona} [${n.etiquetas}]`)); };
      await ver();
      await ver({ etiqueta: 'casa', pagina: 2 });
      await ver({ hecha: false, etiqueta: 'casa' });
      await ver({ etiqueta: "o'clock" });
      await datos.destroy();
    salida: |-
      4 [ '1 Ana [casa]', '2 Ana [casa,urgente]' ]
      3 [ '3 Luis [casa]' ]
      2 [ '2 Ana [casa,urgente]', '3 Luis [casa]' ]
      0 []
    pistas: ['Un QueryBuilder con dos `leftJoinAndSelect`, `take` y `skip`, y `getManyAndCount`.', 'Añade cada filtro con `if` y `andWhere`.', 'La etiqueta, con una subconsulta: `n.id IN (…)`. Si filtras `e.nombre` directamente, pierdes las demás etiquetas.']
    bien: 'El mismo resultado que con los otros tres. La subconsulta es lo que te costó, y es SQL puro.'
---
## Lo que ya sabes

- Los decoradores apuntan; el `DataSource` lee y conecta.
- `insert`, `update` y `delete` van directos. `save` lee, compara y sigue relaciones.
- `undefined` en un filtro **lanza**, desde la versión 1.
- `[]` vacía una relación; `undefined` no la toca.
- `take` cuenta entidades; `limit`, filas.
- Renombrar genera un `DROP`: corrígelo.
- Dentro de una transacción, solo `m`.

## El reto

El quinto ejercicio. Es la cuarta vez que construyes este panel. Fíjate en cuánto código es igual en todos: el que da forma al resultado. Guarda esa idea para la sección 32.

## Llévalo más lejos

1. Hazlo con `find` y dos pasos: primero los `id`, y después las notas con `In(ids)`.
2. Cuenta las consultas que hace tu versión. ¿Por qué son tres y no dos?
3. Conviértelo en un método con `extend`.

## En resumen

TypeORM está en todas partes, sobre todo con NestJS, y la versión 1 le quitó sus peores sorpresas. Pide TypeScript y disciplina con `save`.

Ahora, un ORM que piensa distinto: MikroORM no guarda cuando se lo dices. Apunta los cambios y los envía todos juntos.
