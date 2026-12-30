---
minutos: 15
intro: 'Ya sabes qué hace un ORM por ti y dónde esconde los problemas. Compruébalo, y dale relaciones al tuyo.'
resumen: 'Repaso de los ORM en Node.js: niveles, Active Record y Data Mapper, SQL generado, N+1 y migraciones, y un reto: cargar relaciones en lote.'
ejercicios:
  - id: nivel
    tipo: elige
    enunciado: 'Tu API tiene 4 tablas y 30 filtros combinables en una pantalla de búsqueda. Te gusta SQL. ¿Qué nivel encaja mejor?'
    opciones: ['Constructor de consultas', 'ODM', 'Pegar textos con `if`']
    correcta: 0
    bien: 'Consultas por piezas: justo para lo que nació.'
    mal: 'Lo difícil son las consultas, no los objetos.'
  - id: patron
    tipo: elige
    enunciado: '¿Qué frase es de Data Mapper?'
    opciones: ['El modelo hereda de la clase del ORM', 'Las entidades no saben que existe la base', '`nota.save()`']
    correcta: 1
    bien: 'Otro objeto, el gestor, se encarga de guardarlas.'
    mal: 'En Data Mapper alguien hace el trabajo por ellas.'
  - id: promesas
    tipo: elige
    enunciado: 'Cambias un `for … await` por `Promise.all` y la ruta va más rápida. ¿Curaste el N+1?'
    opciones: ['Sí', 'No: son las mismas consultas, a la vez', 'Solo con PostgreSQL']
    correcta: 1
    bien: 'Y ahora una sola petición se lleva todas las conexiones del grupo.'
    mal: 'Cuenta las consultas, no los segundos.'
  - id: editar
    tipo: elige
    enunciado: 'La migración 007 ya está en producción y tiene un error. ¿Qué haces?'
    opciones: ['Corregir el archivo 007', 'Escribir la 008, que lo arregla', 'Borrarla de la tabla de migraciones']
    correcta: 1
    bien: 'Las bases que ya la ejecutaron no volverán a mirarla.'
    mal: '¿Se ejecutaría otra vez en producción?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** Dale relaciones a un ORM: `incluir(db, filas, { tabla, clave, como })` añade a cada fila la lista de sus hijos, con **una sola consulta**. `clave` es la columna de la tabla hija que apunta al `id` de la fila. Quien no tiene hijos recibe `[]`. Los hijos van por `id`.'
    base: notas
    inicio: |
      import pg from 'pg';

      async function incluir(db, filas, { tabla, clave, como }) {
        for (const f of filas) {
          f[como] = (await db.query(`SELECT * FROM ${tabla} WHERE ${clave} = $1 ORDER BY id`, [f.id])).rows;
        }
        return filas;
      }
    solucion: |
      import pg from 'pg';

      async function incluir(db, filas, { tabla, clave, como }) {
        if (!filas.length) return filas;
        const { rows } = await db.query(`SELECT * FROM ${tabla} WHERE ${clave} = ANY($1) ORDER BY id`, [filas.map((f) => f.id)]);
        const grupos = Map.groupBy(rows, (h) => h[clave]);
        for (const f of filas) f[como] = grupos.get(f.id) ?? [];
        return filas;
      }
    prueba: |
      const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
      await db.connect();
      let veces = 0; const q = db.query.bind(db); db.query = (...a) => { veces++; return q(...a); };
      const { rows: personas } = await q('SELECT id, nombre FROM personas ORDER BY id');
      await incluir(db, personas, { tabla: 'notas', clave: 'persona_id', como: 'notas' });
      for (const p of personas) console.log(p.nombre, p.notas.map((n) => n.texto));
      console.log(await incluir(db, [], { tabla: 'notas', clave: 'persona_id', como: 'notas' }), veces, 'consulta');
      await db.end();
    salida: |-
      Ana [ 'Comprar pan', 'Llamar al banco', 'Leer un capítulo' ]
      Luis [ 'Regar las plantas' ]
      Marta []
      [] 1 consulta
    pistas: ['Una consulta con `= ANY($1)` y todos los `id`.', 'Agrupa los hijos por su clave: `Map.groupBy(rows, (h) => h[clave])`.', 'Si no hay filas, no preguntes nada.']
    bien: 'Acabas de escribir `include`. Así lo hacen, por dentro, los ORM que cargan en lote.'
---
## Lo que ya sabes

- Un ORM **traduce** entre objetos y SQL, y al final siempre hay SQL.
- La escalera: SQL a mano, constructor, ORM y ODM.
- **Active Record**, **Data Mapper**, y los que devuelven solo datos.
- Abrir la ventana al **SQL generado** y contar consultas.
- Reconocer y curar un **N+1**.
- Cambiar tablas con **migraciones** que no rompen a nadie.

## El reto

El quinto ejercicio: `include`, hecho a mano. Es la función que convierte 101 consultas en 2, y cabe en seis líneas.

## Llévalo más lejos

1. Haz también el otro sentido: cada nota con su persona.
2. Permite varios niveles: personas, con sus notas, con sus etiquetas.
3. Añade un límite por padre: «las 3 últimas notas de cada persona». Con SQL se hace con `row_number()` o con `LATERAL`.

## En resumen

A partir de aquí, una sección por herramienta. Todas usan las **mismas tablas**: personas, notas y etiquetas. Así podrás comparar de verdad.

No hace falta leerlas todas. Elige una, y vuelve a la sección 32 para decidir.
