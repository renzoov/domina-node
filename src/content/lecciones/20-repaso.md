---
minutos: 15
intro: Un esquema, permisos, un cargador y un límite. Una biblioteca pequeña con todo lo de la sección.
resumen: Autoevaluación y reto de GraphQL en Node.js, con esquema, resolvers, mutaciones con código de error, DataLoader y permisos en la capa de datos.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '`autor: Persona!` falla. ¿Qué se anula?'
    opciones: ['Solo el autor', 'El objeto que lo contiene', 'Nada']
    correcta: 1
    bien: 'El null sube hasta donde esté permitido.'
    mal: 'El `!` prohíbe que `autor` sea null. ¿Entonces?'
  - id: p2
    tipo: elige
    enunciado: 'Cincuenta notas y 51 consultas a la base. ¿Qué falta?'
    opciones: ['Un índice', 'Un DataLoader', 'Una suscripción']
    correcta: 1
    bien: 'Quedarían en dos.'
    mal: '51 = 1 + 50. Tiene nombre.'
  - id: p3
    tipo: elige
    enunciado: '¿Dónde se decide si Ana puede ver una nota?'
    opciones: ['En `Query.nota`', 'En la capa de datos creada para ella', 'En GraphiQL']
    correcta: 1
    bien: 'Vale para cualquier camino.'
    mal: '¿Por cuántos caminos se llega a esa nota?'
  - id: p4
    tipo: elige
    enunciado: 'La respuesta es un 200. ¿Qué miras después?'
    opciones: ['Nada', '`errors`', 'Las cookies']
    correcta: 1
    bien: 'Y `extensions.code`, no el mensaje.'
    mal: 'En GraphQL los fallos viajan dentro.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: la biblioteca.** Completa `crearApi()`. `libros(primeros = 10)`: máximo 50; si se pasa de ese rango (1–50), error `DATOS_INCORRECTOS`. `Libro.autor`, con **un solo lote** por petición (`base.autores(ids)`, que da las filas en cualquier orden). `prestar(id)`: sin persona (cabecera `x-soy`), `SIN_SESION`; si no existe, `NO_EXISTE`; si ya está prestado, `OCUPADO`; si va bien, devuelve el libro. `Libro.prestadoA` solo lo ve quien lo tiene; para los demás es `null`, y `Libro.libre` lo ven todos.'
    inicio: |
      import { createYoga, createSchema } from 'graphql-yoga';
      import { GraphQLError } from 'graphql';
      import DataLoader from 'dataloader';

      const base = {
        libros: [['1', 'Rayuela', 'a'], ['2', 'Bestiario', 'a'], ['3', 'Ficciones', 'b']]
          .map(([id, titulo, autorId]) => ({ id, titulo, autorId, prestadoA: null })),
        async autores(ids) {
          console.log('autores', ids);
          return [{ id: 'b', nombre: 'Borges' }, { id: 'a', nombre: 'Cortázar' }].filter((x) => ids.includes(x.id));
        },
      };

      const typeDefs = `
        type Autor { id: ID! nombre: String! }
        type Libro { id: ID! titulo: String! autor: Autor! libre: Boolean! prestadoA: String }
        type Query { libros(primeros: Int = 10): [Libro!] }
        type Mutation { prestar(id: ID!): Libro }
      `;

      function crearApi() {
      }
    solucion: |
      import { createYoga, createSchema } from 'graphql-yoga';
      import { GraphQLError } from 'graphql';
      import DataLoader from 'dataloader';

      const base = {
        libros: [['1', 'Rayuela', 'a'], ['2', 'Bestiario', 'a'], ['3', 'Ficciones', 'b']]
          .map(([id, titulo, autorId]) => ({ id, titulo, autorId, prestadoA: null })),
        async autores(ids) {
          console.log('autores', ids);
          return [{ id: 'b', nombre: 'Borges' }, { id: 'a', nombre: 'Cortázar' }].filter((x) => ids.includes(x.id));
        },
      };

      const typeDefs = `
        type Autor { id: ID! nombre: String! }
        type Libro { id: ID! titulo: String! autor: Autor! libre: Boolean! prestadoA: String }
        type Query { libros(primeros: Int = 10): [Libro!] }
        type Mutation { prestar(id: ID!): Libro }
      `;

      const fallo = (code, mensaje) => new GraphQLError(mensaje, { extensions: { code } });

      function crearApi() {
        const resolvers = {
          Query: {
            libros(_, { primeros }) {
              if (primeros < 1 || primeros > 50) throw fallo('DATOS_INCORRECTOS', '`primeros` va de 1 a 50');
              return base.libros.slice(0, primeros);
            },
          },
          Mutation: {
            prestar(_, { id }, { persona }) {
              if (!persona) throw fallo('SIN_SESION', 'Entra primero');
              const libro = base.libros.find((l) => l.id === id);
              if (!libro) throw fallo('NO_EXISTE', 'Ese libro no existe');
              if (libro.prestadoA) throw fallo('OCUPADO', 'Ya está prestado');
              libro.prestadoA = persona;
              return libro;
            },
          },
          Libro: {
            autor: (libro, _, { autores }) => autores.load(libro.autorId),
            libre: (libro) => libro.prestadoA === null,
            prestadoA: (libro, _, { persona }) => (libro.prestadoA === persona ? persona : null),
          },
        };

        return createYoga({
          logging: false,
          schema: createSchema({ typeDefs, resolvers }),
          context: ({ request }) => ({
            persona: request.headers.get('x-soy'),
            autores: new DataLoader(async (ids) => {
              const porId = new Map((await base.autores(ids)).map((a) => [a.id, a]));
              return ids.map((id) => porId.get(id) ?? null);
            }),
          }),
        });
      }
    prueba: |
      const api = crearApi();
      const pide = async (query, soy) => { const r = await api.fetch('http://x/graphql', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(soy && { 'x-soy': soy }) }, body: JSON.stringify({ query }) }); const { data, errors } = await r.json(); console.log(errors ? errors.map((e) => e.extensions.code).join() : JSON.stringify(data)); };
      await pide('{ libros { titulo autor { nombre } } }');
      await pide('{ libros(primeros: 1) { titulo } }');
      await pide('{ libros(primeros: 51) { id } }');
      await pide('mutation { prestar(id: 1) { id } }');
      await pide('mutation { prestar(id: 1) { titulo libre prestadoA } }', 'ana');
      await pide('mutation { prestar(id: 1) { id } }', 'luis');
      await pide('mutation { prestar(id: 9) { id } }', 'luis');
      await pide('{ libros(primeros: 1) { libre prestadoA } }', 'luis');
      await pide('{ libros(primeros: 1) { libre prestadoA } }', 'ana');
    salida: "autores [ 'a', 'b' ]\n{\"libros\":[{\"titulo\":\"Rayuela\",\"autor\":{\"nombre\":\"Cortázar\"}},{\"titulo\":\"Bestiario\",\"autor\":{\"nombre\":\"Cortázar\"}},{\"titulo\":\"Ficciones\",\"autor\":{\"nombre\":\"Borges\"}}]}\n{\"libros\":[{\"titulo\":\"Rayuela\"}]}\nDATOS_INCORRECTOS\nSIN_SESION\n{\"prestar\":{\"titulo\":\"Rayuela\",\"libre\":false,\"prestadoA\":\"ana\"}}\nOCUPADO\nNO_EXISTE\n{\"libros\":[{\"libre\":false,\"prestadoA\":null}]}\n{\"libros\":[{\"libre\":false,\"prestadoA\":\"ana\"}]}"
    pistas: ['`crearApi` devuelve `createYoga({ logging: false, schema, context })`. En el contexto: la persona y un `DataLoader` **nuevo** cada vez.', 'Los autores llegan en otro orden: pásalos a un `Map` y recorre `ids`.', '`libre` y `prestadoA` son *resolvers* de `Libro`. El segundo compara `libro.prestadoA` con la persona del contexto.']
    bien: '¡Reto superado! Una consulta de autores para toda la lista y ni un dato privado fuera de sitio.'
---
## Lo que ya sabes

```fichas
- ['Esquema', 'Tipos, `!`, `input`, `enum` y uniones.']
- ['*Resolvers*', 'Padre, argumentos y contexto. Solo lo pedido.']
- ['DataLoader', 'Una consulta en lugar de cien.']
- ['Permisos', 'En los datos, no en el camino.']
- ['Límites', 'Por lista, por hondura y por coste.']
```

## El reto

Una biblioteca con préstamos. Los datos ya están; faltan los *resolvers*, los permisos y el cargador. La línea `autores [ 'a', 'b' ]` debe salir **una sola vez**.

## Llévalo más lejos

- Añade `Subscription.devuelto`, que avise cuando un libro queda libre.
- Pagina `libros` con un cursor.
- Escribe la prueba con `node:test` que vigile cuántos lotes se hacen.

## En resumen

- GraphQL deja elegir a quien pregunta, y eso se paga con cuidado en el servidor.
- El esquema es el acuerdo.
- Misma lógica debajo, otra puerta.
