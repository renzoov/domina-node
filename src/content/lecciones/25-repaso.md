---
minutos: 15
intro: 'Consultas que cambian de forma, tipos que vigilan y transacciones cortas. Compruébalo, y arma un buscador completo.'
resumen: 'Repaso de Knex y Kysely en Node.js: consultas por piezas, uniones, migraciones, tipos y transacciones, con un reto: un listado con filtros.'
ejercicios:
  - id: copia
    tipo: elige
    enunciado: 'En Knex, `const total = base.count(); const pagina = base.limit(10);` sale mal. ¿Por qué?'
    opciones: ['`count` no existe', 'Las dos cambian la **misma** consulta: falta `clone()`', 'Hay que poner `limit` antes']
    correcta: 1
    bien: '`base.clone()` para cada una, y no se estorban.'
    mal: '¿Cuántas consultas hay ahí en realidad?'
  - id: tipos
    tipo: elige
    enunciado: '¿Cuándo te avisa Kysely de una columna mal escrita?'
    opciones: ['Al compilar o en el editor, si usas TypeScript', 'Al ejecutar', 'Al conectarse']
    correcta: 0
    bien: 'Al ejecutar no comprueba nada: sería PostgreSQL quien protestara.'
    mal: 'Los tipos no existen cuando el programa corre.'
  - id: deshacer
    tipo: elige
    enunciado: '`migrate:rollback` en producción, después de una migración que borró una columna. ¿Qué recuperas?'
    opciones: ['La columna con sus datos', 'La columna, vacía', 'Nada: da error']
    correcta: 1
    bien: '`down` vuelve a crear la forma, no los datos. Para eso están las copias de seguridad.'
    mal: '¿De dónde saldrían los datos?'
  - id: donde
    tipo: elige
    enunciado: 'En un `leftJoin` de personas con notas, pones `where(''n.hecha'', false)`. ¿Qué ocurre con Marta, que no tiene notas?'
    opciones: ['Sale con 0', 'Desaparece', 'Sale repetida']
    correcta: 1
    bien: 'Su `n.hecha` es `NULL`, y `NULL` no es `false`. La condición iba en la unión.'
    mal: '¿Cuánto vale `n.hecha` en su fila?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** Completa `listar(db, opciones)` con Knex. Filtros opcionales: `hecha`, `persona` (nombre exacto) y `etiqueta` (nombre). Devuelve `{ total, notas }`: `total` cuenta **todas** las que cumplen, como número, y `notas` es la página (`pagina` desde 1, `porPagina`), por `id`, con `id`, `texto` y `persona`. Una nota no se repite aunque tenga dos etiquetas.'
    base: notas
    inicio: |
      import knex from 'knex';

      async function listar(db, { hecha, persona, etiqueta, pagina = 1, porPagina = 2 } = {}) {
        const base = db('notas as n').leftJoin('personas as p', 'p.id', 'n.persona_id');
        const notas = await base.select('n.id', 'n.texto', 'p.nombre as persona').orderBy('n.id');
        return { total: notas.length, notas };
      }
    solucion: |
      import knex from 'knex';

      async function listar(db, { hecha, persona, etiqueta, pagina = 1, porPagina = 2 } = {}) {
        const base = db('notas as n').leftJoin('personas as p', 'p.id', 'n.persona_id');
        if (hecha !== undefined) base.where('n.hecha', hecha);
        if (persona) base.where('p.nombre', persona);
        if (etiqueta) {
          base.whereIn('n.id', db('notas_etiquetas as ne').join('etiquetas as e', 'e.id', 'ne.etiqueta_id')
            .where('e.nombre', etiqueta).select('ne.nota_id'));
        }
        const { total } = await base.clone().count({ total: '*' }).first();
        const notas = await base.clone().select('n.id', 'n.texto', 'p.nombre as persona')
          .orderBy('n.id').limit(porPagina).offset((pagina - 1) * porPagina);
        return { total: Number(total), notas };
      }
    prueba: |
      const db = knex({ client: 'pg', connection: process.env.DATABASE_URL });
      const ver = async (o) => { const { total, notas } = await listar(db, o); console.log(total, notas.map((n) => `${n.id} ${n.persona}`)); };
      await ver();
      await ver({ pagina: 2 });
      await ver({ etiqueta: 'casa', pagina: 2 });
      await ver({ persona: 'Ana', hecha: false });
      await ver({ etiqueta: 'nada' });
      await db.destroy();
    salida: |-
      4 [ '1 Ana', '2 Ana' ]
      4 [ '3 Luis', '4 Ana' ]
      3 [ '3 Luis' ]
      2 [ '2 Ana', '4 Ana' ]
      0 []
    pistas: ['Los filtros se ponen en `base`. Después, `base.clone()` para contar y otra vez para la página.', 'Para la etiqueta, una subconsulta: `base.whereIn(''n.id'', db(''notas_etiquetas as ne'').join(…).select(''ne.nota_id''))`. Así nada se repite.', 'El salto: `(pagina - 1) * porPagina`. Y `count` llega como texto: `Number(total)`.']
    bien: 'Este es el listado de cualquier panel de administración. Dos consultas, los mismos filtros en las dos, y ningún texto pegado.'
---
## Lo que ya sabes

- Un constructor escribe SQL **por piezas**, con los valores aparte.
- Knex **modifica** la consulta; Kysely devuelve **otra**.
- `insert` y `update` no devuelven filas sin `returning`.
- En una unión, los nombres repetidos **se pisan**.
- Migraciones por lotes, con candado, y *seeds* que vacían antes.
- Kysely vigila los nombres, si escribes en TypeScript.
- Dentro de una transacción, siempre `trx`.

## El reto

El quinto ejercicio: un listado con filtros, total y páginas. Es la prueba de fuego de cualquier herramienta de datos. Guárdalo: en las secciones siguientes harás el mismo con cada ORM.

## Llévalo más lejos

1. Escríbelo con Kysely. ¿Qué cambia al partir de una base común?
2. Cambia `offset` por paginación con cursor (23.12).
3. Permite ordenar por una columna que llega en la petición. Cuidado: el nombre de una columna no puede ser un parámetro. Usa una lista de permitidas.

## En resumen

Si te gusta SQL, puede que ya hayas encontrado tu herramienta: hay empresas enormes que no usan nada por encima de esto.

Lo que viene añade **modelos y relaciones**. Empezamos por Prisma.
