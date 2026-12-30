---
minutos: 15
intro: 'El final de la línea 3. Cuatro decisiones como las que tomarás en el trabajo, y un reto: añadir una sexta herramienta sin que nadie lo note.'
resumen: 'Repaso de cómo elegir ORM en Node.js: contratos, número de consultas, SQL cuando conviene y un reto: un repositorio con Knex que pasa el contrato.'
ejercicios:
  - id: lenta
    tipo: elige
    enunciado: 'Una compañera propone cambiar de ORM porque la portada tarda dos segundos. ¿Qué le pides antes?'
    opciones: ['Una comparativa de internet', 'El número de consultas de la portada, y el plan de la más lenta', 'Que espere a la próxima versión']
    correcta: 1
    bien: 'Dos segundos no son del ORM. Son muchas consultas, o una sin índice.'
    mal: 'Recuerda la tabla de tiempos: ¿de qué tamaño son las diferencias entre herramientas?'
  - id: frontera
    tipo: elige
    enunciado: '¿Qué debe devolver `usuarios.buscar(id)` a tus rutas?'
    opciones: ['La entidad del ORM', 'Un objeto sencillo, con la forma que tú definiste', 'La consulta, para que la ruta la termine']
    correcta: 1
    bien: 'Así, la ruta no sabe qué hay debajo, y no se te escapa ningún campo en la respuesta.'
    mal: '¿Cuál de las tres sobrevive a un cambio de herramienta?'
  - id: informe
    tipo: elige
    enunciado: 'Un informe con tres agrupaciones. Tu ORM puede hacerlo con treinta líneas. En SQL son ocho. ¿Qué eliges?'
    opciones: ['El ORM, por coherencia', 'SQL, en su función y con su prueba']
    correcta: 1
    bien: 'La coherencia que importa es que esté en su sitio y que se entienda.'
    mal: '¿Cuál entenderá mejor quien lo lea dentro de un año?'
  - id: nuevo
    tipo: elige
    enunciado: 'Proyecto nuevo: TypeScript, PostgreSQL, y un equipo cómodo con SQL que quiere relaciones sin esfuerzo. ¿Cuál pruebas primero?'
    opciones: ['Sequelize', 'Drizzle', 'Mongoose']
    correcta: 1
    bien: 'Encaja con las tres condiciones. Prisma sería la otra finalista.'
    mal: 'Repasa la tabla de 32.5 con esas tres condiciones.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** Escribe la versión con **Knex** del contrato: `abrir(mirar)` con `listar({ hecha, etiqueta })`, `crear({ texto, personaId })` y `cerrar()`. Cada consulta avisa a `mirar(sql)`. Tiene que responder igual que `con-pg.mjs`, con **dos** consultas como mucho en `listar`, y ninguna de más si no hay notas.'
    base: repos
    inicio: |
      import knex from 'knex';
      import * as pg from './con-pg.mjs';

      function abrir(mirar = () => {}) {
        const db = knex({ client: 'pg', connection: process.env.DATABASE_URL });
        db.on('query', (q) => mirar(q.sql));
        return {
          async listar({ hecha, etiqueta } = {}) {
            return db('notas').select('id', 'texto').orderBy('id');
          },
          async crear({ texto, personaId }) {
            return 0;
          },
          cerrar: () => db.destroy(),
        };
      }
    solucion: |
      import knex from 'knex';
      import * as pg from './con-pg.mjs';

      function abrir(mirar = () => {}) {
        const db = knex({ client: 'pg', connection: process.env.DATABASE_URL });
        db.on('query', (q) => mirar(q.sql));
        const uniones = () => db('notas_etiquetas as ne').join('etiquetas as e', 'e.id', 'ne.etiqueta_id');
        return {
          async listar({ hecha, etiqueta } = {}) {
            const notas = await db('notas as n').leftJoin('personas as p', 'p.id', 'n.persona_id')
              .select('n.id', 'n.texto', 'p.nombre as persona').orderBy('n.id')
              .modify((q) => {
                if (hecha !== undefined) q.where('n.hecha', hecha);
                if (etiqueta) q.whereIn('n.id', uniones().where('e.nombre', etiqueta).select('ne.nota_id'));
              });
            if (!notas.length) return [];
            const filas = await uniones().whereIn('ne.nota_id', notas.map((n) => n.id)).select('ne.nota_id', 'e.nombre').orderBy('e.nombre');
            const porNota = Map.groupBy(filas, (f) => f.nota_id);
            return notas.map((n) => ({ ...n, etiquetas: (porNota.get(n.id) ?? []).map((f) => f.nombre) }));
          },
          async crear({ texto, personaId }) {
            const [{ id }] = await db('notas').insert({ texto, persona_id: personaId }).returning('id');
            return id;
          },
          cerrar: () => db.destroy(),
        };
      }
    prueba: |
      let veces = 0;
      const [mia, suya] = [abrir(() => veces++), pg.abrir()];
      for (const filtro of [undefined, { hecha: false }, { etiqueta: 'casa' }, { hecha: false, etiqueta: 'urgente' }, { etiqueta: "o'clock" }]) {
        veces = 0;
        const [a, b] = [await mia.listar(filtro), await suya.listar(filtro)];
        console.log(JSON.stringify(a) === JSON.stringify(b), a.length, veces <= (a.length ? 2 : 1));
      }
      const id = await mia.crear({ texto: 'Con Knex', personaId: 3 });
      console.log((await suya.listar()).find((n) => n.id === id));
      await mia.cerrar(); await suya.cerrar();
    salida: |-
      true 4 true
      true 3 true
      true 3 true
      true 1 true
      true 0 true
      { id: 5, texto: 'Con Knex', persona: 'Marta', etiquetas: [] }
    pistas: ['Primera consulta: `notas` con `leftJoin` a `personas`. Los filtros opcionales, dentro de `.modify((q) => { … })`.', 'La etiqueta, con una subconsulta: `q.whereIn(''n.id'', …select(''ne.nota_id''))`. Así no pierdes las demás etiquetas.', 'Segunda consulta: todas las etiquetas de esas notas con `whereIn`, y `Map.groupBy` para repartirlas. Si no hay notas, vuelve antes.']
    bien: 'Una herramienta más, el mismo contrato, y ninguna ruta que cambiar. Eso es dominar los datos en Node.'
---
## Lo que ya sabes

- La pregunta y la respuesta son iguales en todos; cambia **cómo se guarda** y qué devuelven.
- Un N+1 cuesta más que la diferencia entre dos ORM.
- Las rutas piden cosas de tu negocio, y reciben datos sencillos.
- Una **prueba de contrato** hace intercambiables las herramientas.
- ORM para el día a día, SQL para resumir. En el mismo proyecto.
- Primero lo que ya hay, después los datos, después el equipo.

## El reto

Escribir la sexta versión. Si te sale con el contrato delante y sin mirar las otras, puedes entrar en cualquier proyecto de Node y entender su capa de datos en una mañana.

## Llévalo más lejos

1. Añade `paginar({ despues, limite })` al contrato, por cursor, en dos de las versiones.
2. Escribe la versión con el ORM que uses en el trabajo.
3. Haz que un texto vacío lance tu propio error, `DatosInvalidos`, igual en todas.

## En resumen

Has terminado la línea **Datos y ORM**. Empezaste con una tabla y un `INSERT`, y ahora sabes elegir, medir y cambiar la herramienta que hay en medio.

Queda la última línea: llevar todo esto a **producción**.
