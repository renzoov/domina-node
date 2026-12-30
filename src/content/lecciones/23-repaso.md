---
minutos: 20
intro: 'Tablas, uniones, transacciones, índices, páginas y caché. Compruébalo, y después construye la parte difícil de una tienda: vender sin equivocarse.'
resumen: 'Repaso de bases de datos con Node.js: PostgreSQL y MongoDB, inyección SQL, transacciones, índices y paginación, y un reto con existencias y pedidos.'
ejercicios:
  - id: inyeccion
    tipo: elige
    enunciado: '¿Dónde va el `%` de una búsqueda segura?'
    opciones: ['``ILIKE ''%${q}%''``', '`ILIKE ''%$1%''`', '`ILIKE $1`, con ``[`%${q}%`]``']
    correcta: 2
    bien: 'El valor entero, con sus `%`, viaja aparte.'
    mal: 'Dentro de unas comillas, `$1` es solo un texto.'
  - id: conexion
    tipo: elige
    enunciado: 'Una transacción con `grupo.query(''BEGIN'')` falla de forma rara, a veces. ¿Por qué?'
    opciones: ['`BEGIN` necesita permisos', 'Cada `query` puede ir por una conexión distinta', 'Falta un índice']
    correcta: 1
    bien: 'Toma una con `grupo.connect()` y úsala para todo.'
    mal: '¿Quién decide qué conexión usa `grupo.query`?'
  - id: anida
    tipo: elige
    enunciado: 'En MongoDB, ¿qué **no** anidarías?'
    opciones: ['Las líneas de un pedido', 'Las visitas a una página', 'Las tres direcciones de una persona']
    correcta: 1
    bien: 'Crecen sin límite. Van en su colección.'
    mal: '¿Cuál de las tres listas no tiene final?'
  - id: indice
    tipo: elige
    enunciado: '`EXPLAIN` dice `Seq Scan` y `Rows Removed by Filter: 980000`. ¿Qué haces?'
    opciones: ['Poner Redis', 'Crear un índice con la columna del filtro', 'Comprar un servidor mayor']
    correcta: 1
    bien: 'Lee casi un millón de filas para tirarlas. Empieza por ahí, siempre.'
    mal: '¿Por qué lee tantas filas que no quiere?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** Completa `pedir(grupo, cliente, lineas)`: en **una transacción**, crea el pedido, resta las existencias de cada producto (sin bajar de cero) y guarda sus líneas con el precio del momento. Devuelve `{ pedido, total }`. Si falta un producto, lanza `Error(''sin existencias: <id>'')` y no queda **nada** guardado.'
    inicio: |
      import pg from 'pg';

      async function pedir(grupo, cliente, lineas) {
        const { rows } = await grupo.query('INSERT INTO pedidos (cliente) VALUES ($1) RETURNING id', [cliente]);
        // resta existencias, guarda las líneas y suma el total
        return { pedido: rows[0].id, total: 0 };
      }
    solucion: |
      import pg from 'pg';

      async function pedir(grupo, cliente, lineas) {
        const c = await grupo.connect();
        try {
          await c.query('BEGIN');
          const { rows } = await c.query('INSERT INTO pedidos (cliente) VALUES ($1) RETURNING id', [cliente]);
          const pedido = rows[0].id;
          let total = 0;
          for (const { producto, cantidad } of [...lineas].sort((a, b) => a.producto - b.producto)) {
            const r = await c.query(
              'UPDATE productos SET quedan = quedan - $2 WHERE id = $1 AND quedan >= $2 RETURNING precio',
              [producto, cantidad],
            );
            if (!r.rowCount) throw new Error(`sin existencias: ${producto}`);
            const { precio } = r.rows[0];
            await c.query('INSERT INTO lineas VALUES ($1, $2, $3, $4)', [pedido, producto, cantidad, precio]);
            total += precio * cantidad;
          }
          await c.query('COMMIT');
          return { pedido, total };
        } catch (error) {
          await c.query('ROLLBACK');
          throw error;
        } finally {
          c.release();
        }
      }
    prueba: |
      const grupo = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2, connectionTimeoutMillis: 500 });
      await grupo.query(`
        CREATE TABLE productos (id int PRIMARY KEY, precio int, quedan int CHECK (quedan >= 0));
        CREATE TABLE pedidos (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, cliente text);
        CREATE TABLE lineas (pedido_id int REFERENCES pedidos, producto int, cantidad int, precio int);
        INSERT INTO productos VALUES (1, 9, 5), (2, 20, 1)`);
      const mira = async () => (await grupo.query("SELECT (SELECT string_agg(quedan::text, ',' ORDER BY id) FROM productos) AS quedan, (SELECT count(*)::int FROM pedidos) AS pedidos, (SELECT count(*)::int FROM lineas) AS lineas")).rows[0];
      console.log(await pedir(grupo, 'Ana', [{ producto: 1, cantidad: 2 }, { producto: 2, cantidad: 1 }]));
      console.log(await mira());
      await pedir(grupo, 'Luis', [{ producto: 1, cantidad: 1 }, { producto: 2, cantidad: 1 }]).then(console.log, (e) => console.log(e.message));
      console.log(await mira());
      process.exit();
    salida: |-
      { pedido: 1, total: 38 }
      { quedan: '3,0', pedidos: 1, lineas: 2 }
      sin existencias: 2
      { quedan: '3,0', pedidos: 1, lineas: 2 }
    pistas: ['El esqueleto es el de 23.7: `connect`, `BEGIN`, `COMMIT`, `ROLLBACK` y `release`.', 'Restar y comprobar en una orden: `UPDATE productos SET quedan = quedan - $2 WHERE id = $1 AND quedan >= $2 RETURNING precio`. Si `rowCount` es 0, lanza el error.', 'Guarda la línea con el `precio` que devolvió el `UPDATE`, y suma `precio * cantidad`.']
    bien: 'Nunca vendes lo que no tienes, ni dejas un pedido a medias. Y ordenar las líneas por producto evita el abrazo mortal.'
---
## Lo que ya sabes

- Elegir entre **tablas y documentos** según tus preguntas, y levantarlos con Docker.
- Compartir un **grupo de conexiones** y devolver siempre la que tomas.
- Escribir SQL con **parámetros**, `RETURNING` y uniones.
- Agrupar cambios en una **transacción**, y resistir a dos personas a la vez.
- Modelar en MongoDB: **anidar o referenciar**.
- Leer un `EXPLAIN`, paginar con **cursor**, buscar texto y guardar en **Redis**.

## El reto

Es el quinto ejercicio: crear un pedido. Reúne lo más delicado de la sección.

```fichas
- ['Todo o nada', 'Pedido, existencias y líneas van juntos.']
- ['Sin hueco', 'Se resta y se comprueba en la misma orden.']
- ['El precio de hoy', 'Se copia en la línea: mañana puede cambiar.']
```

La primera versión que se te ocurra quizá funcione con un cliente. La prueba mira qué queda **después de un fallo**.

## Llévalo más lejos

1. Añade una clave de idempotencia (12.7): repetir la misma petición devuelve el mismo pedido.
2. Lista los pedidos de un cliente con sus líneas, en una consulta con `json_agg`.
3. Guarda en Redis los cinco productos más vendidos, con un `zAdd`, y bórralo al vender.
4. Rehaz el pedido en MongoDB. ¿Necesitas una transacción?

## En resumen

Ya hablas con la base sin intermediarios. En la próxima sección entran los ORM, y sabrás juzgar lo que hacen porque conoces lo que hay debajo.
