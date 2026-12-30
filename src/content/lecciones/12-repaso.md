---
minutos: 14
intro: Métodos, huecos, comodines, routers y buenas costumbres. Todo junto en una API que se deja adivinar.
resumen: Autoevaluación y reto de la sección de rutas en Express 5, con Router, parámetros, consultas, versiones e idempotencia.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Qué ruta acepta `/fotos/2026/enero/1.png` entera?'
    opciones: ['`/fotos/:ruta`', '`/fotos/*ruta`', '`/fotos{/:ruta}`']
    correcta: 1
    bien: 'El comodín cruza barras y da una lista.'
    mal: 'Un parámetro se detiene en la primera barra.'
  - id: p2
    tipo: elige
    enunciado: 'Dentro de un router montado en `/api`, ¿dónde está la dirección completa?'
    opciones: ['`req.url`', '`req.originalUrl`', '`req.path`']
    correcta: 1
    bien: 'Las otras dos ya perdieron el prefijo.'
    mal: '`app.use` quita el prefijo antes de llamar al router.'
  - id: p3
    tipo: elige
    enunciado: '`GET /notas/abc`, y los id son números. ¿Qué respondes?'
    opciones: ['400', '500', '200 con `null`']
    correcta: 0
    bien: 'La petición está mal escrita.'
    mal: 'El fallo es de quien pregunta, no del servidor.'
  - id: p4
    tipo: elige
    enunciado: '¿Qué petición **no** deberías reintentar sin una clave?'
    opciones: ['`PUT /notas/7`', '`DELETE /notas/7`', '`POST /pagos`']
    correcta: 2
    bien: 'Cada `POST` añade otro.'
    mal: '¿Cuál deja un resultado distinto la segunda vez?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: una biblioteca.** Con un `Router` montado en `/v1/libros`: `GET /` responde `{ datos, total }` y acepta `?autor=`; `GET /:id` da el libro, **400** si el id no es un entero y **404** si no existe; `POST /` crea y responde **201** con `Location`; `GET /:id/portada{.:tipo}` responde el texto `portada 1 en png` (si falta el tipo, `jpg`). Los errores, siempre `{ "error": "…" }`.'
    inicio: |
      import express, { Router } from 'express';

      const libros = new Map([
        [1, { id: 1, titulo: 'Rayuela', autor: 'Cortázar' }],
        [2, { id: 2, titulo: 'Ficciones', autor: 'Borges' }],
        [3, { id: 3, titulo: 'El Aleph', autor: 'Borges' }],
      ]);

      const app = express();
      app.use(express.json());

      app.listen(3000);
    solucion: |
      import express, { Router } from 'express';

      const libros = new Map([
        [1, { id: 1, titulo: 'Rayuela', autor: 'Cortázar' }],
        [2, { id: 2, titulo: 'Ficciones', autor: 'Borges' }],
        [3, { id: 3, titulo: 'El Aleph', autor: 'Borges' }],
      ]);

      const app = express();
      app.use(express.json());

      const router = Router();

      router.param('id', (req, res, next, texto) => {
        const id = Number(texto);
        if (!Number.isInteger(id)) return res.status(400).json({ error: 'El id debe ser un entero' });
        req.libro = libros.get(id);
        if (!req.libro) return res.status(404).json({ error: 'No existe' });
        next();
      });

      router.get('/', (req, res) => {
        const { autor } = req.query;
        const datos = [...libros.values()].filter((l) => !autor || l.autor === autor);
        res.json({ datos, total: datos.length });
      });

      router.get('/:id', (req, res) => res.json(req.libro));

      router.get('/:id/portada{.:tipo}', (req, res) => {
        res.send(`portada ${req.libro.id} en ${req.params.tipo ?? 'jpg'}`);
      });

      router.post('/', (req, res) => {
        const libro = { id: libros.size + 1, titulo: req.body.titulo, autor: req.body.autor };
        libros.set(libro.id, libro);
        res.status(201).location(`${req.baseUrl}/${libro.id}`).json(libro);
      });

      app.use('/v1/libros', router);
      app.listen(3000);
    prueba: |
      await new Promise((r) => setTimeout(r, 30));
      const pide = async (ruta, op) => { const r = await fetch('http://localhost:3000/v1/libros' + ruta, op), t = await r.text(); console.log(r.status, r.headers.get('location') ?? '', /4\d\d/.test(r.status) ? typeof JSON.parse(t).error : t); };
      await pide('?autor=Borges');
      await pide('/1'); await pide('/uno'); await pide('/9');
      await pide('/1/portada.png'); await pide('/2/portada');
      await pide('', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"titulo":"Pedro Páramo","autor":"Rulfo"}' });
      await pide('/4');
      process.exit();
    salida: "200  {\"datos\":[{\"id\":2,\"titulo\":\"Ficciones\",\"autor\":\"Borges\"},{\"id\":3,\"titulo\":\"El Aleph\",\"autor\":\"Borges\"}],\"total\":2}\n200  {\"id\":1,\"titulo\":\"Rayuela\",\"autor\":\"Cortázar\"}\n400  string\n404  string\n200  portada 1 en png\n200  portada 2 en jpg\n201 /v1/libros/4 {\"id\":4,\"titulo\":\"Pedro Páramo\",\"autor\":\"Rulfo\"}\n200  {\"id\":4,\"titulo\":\"Pedro Páramo\",\"autor\":\"Rulfo\"}"
    pistas: ['Empieza por `router.param("id", …)`: ahí van juntos el 400 y el 404, y dejas el libro en `req.libro`.', 'La lista: filtra por `req.query.autor` solo si viene. Monta el router con `app.use("/v1/libros", router)`.', 'La portada es `router.get("/:id/portada{.:tipo}", …)`. Para `Location`, usa `req.baseUrl`.']
    bien: '¡Reto superado! Una API que alguien puede adivinar sin leer nada.'
---
## Lo que ya sabes

```fichas
- ['Encontrar', 'Método, parámetros, comodines y opcionales.']
- ['Ordenar', 'Un `Router` por tema, montado con su prefijo.']
- ['Diseñar', 'Cosas en plural, códigos honestos y versiones.']
- ['Repetir', 'Claves para que un reintento no duplique.']
```

## El reto

Una biblioteca con cinco rutas. El truco está en **no repetir** la comprobación del `id`: aparece en dos rutas y mañana estará en seis.

## Llévalo más lejos

- Añade `PATCH` y `DELETE` sin volver a escribir la validación.
- Pagina la lista con `?pagina=` y `?limite=`.
- Haz que `POST` exija `Idempotency-Key`.
- Monta una `/v2` donde el autor sea un objeto con nombre y país.

## En resumen

- Lo fijo antes que los huecos, y el comodín al final.
- Lo que llega en la dirección es texto de otra persona.
- La forma de tu API es una promesa.
