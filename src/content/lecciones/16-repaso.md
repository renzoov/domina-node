---
minutos: 18
intro: Rutas, esquemas, errores, capas, páginas y documento. La API que escribiste a mano ya vive en Express.
resumen: 'Autoevaluación y reto de la mudanza a Express 5: una API completa en capas con Router, Zod, errores con forma única y dependencias por parámetro.'
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Qué hizo fácil la mudanza?'
    opciones: ['Que los datos no sabían nada de HTTP', 'Que Express se parece a Node', 'La suerte']
    correcta: 0
    bien: 'Solo hubo que cambiar el borde.'
    mal: '¿Qué archivo no se tocó?'
  - id: p2
    tipo: elige
    enunciado: '`crearApp({ notas })` recibe la lógica en lugar de importarla. ¿Para qué?'
    opciones: ['Para ir más rápido', 'Para poder darle otra en las pruebas', 'Porque Express lo exige']
    correcta: 1
    bien: 'Con datos en memoria, cada prueba empieza limpia.'
    mal: '¿Quién más llama a `crearApp`, aparte del servidor?'
  - id: p3
    tipo: elige
    enunciado: 'Al editar llega `{ "hehca": true }`. ¿Qué prefieres?'
    opciones: ['200 sin cambiar nada', '400: ese campo no existe', 'Guardarlo igual']
    correcta: 1
    bien: 'Un error visible ahorra una tarde de búsqueda.'
    mal: 'La persona cree que marcó la nota.'
  - id: p4
    tipo: elige
    enunciado: '¿Cómo evitas que la documentación contradiga al código?'
    opciones: ['Revisándola cada mes', 'Generando los esquemas desde los que validan', 'No documentando']
    correcta: 1
    bien: 'Un origen, dos usos.'
    mal: 'La memoria falla; un único origen, no.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: préstamos de una biblioteca.** Escribe `crearApp({ libros })`. `GET /libros?libre=si` → `{ datos }`, solo los que están libres (sin `libre`, todos; otro valor, 400). `POST /libros/:id/prestamo` con `{ persona }` → 201 con el libro; si ya está prestado, 409 `prestado`. `DELETE /libros/:id/prestamo` → 204; si estaba libre, 409 `libre`. Libro desconocido, 404 `no_existe`; datos malos, 400 `datos`. Error: `{ error: { codigo } }`. `libros` es un `Map` de id a `{ id, titulo, persona }`, con `persona: null` si está libre.'
    inicio: |
      import express from 'express';
      import { z } from 'zod';

      function crearApp({ libros }) {
        const app = express();
        return app;
      }
    solucion: |
      import express from 'express';
      import { z } from 'zod';

      const fallo = (estado, codigo) => Object.assign(new Error(codigo), { estado, codigo });

      const Filtro = z.object({ libre: z.enum(['si']).optional() });
      const Id = z.object({ id: z.coerce.number().int().min(1) });
      const Prestamo = z.object({ persona: z.string().trim().min(1) });

      function crearLogica(libros) {
        const ver = (id) => libros.get(id) ?? (() => { throw fallo(404, 'no_existe'); })();
        return {
          listar: (soloLibres) => [...libros.values()].filter((l) => !soloLibres || !l.persona),
          prestar(id, persona) {
            const libro = ver(id);
            if (libro.persona) throw fallo(409, 'prestado');
            return Object.assign(libro, { persona });
          },
          devolver(id) {
            const libro = ver(id);
            if (!libro.persona) throw fallo(409, 'libre');
            libro.persona = null;
          },
        };
      }

      function crearApp({ libros }) {
        const logica = crearLogica(libros);
        const app = express();
        app.use(express.json());

        app.get('/libros', (req, res) => {
          const { libre } = Filtro.parse(req.query);
          res.json({ datos: logica.listar(libre === 'si') });
        });

        app.route('/libros/:id/prestamo')
          .post((req, res) => {
            const { id } = Id.parse(req.params);
            const { persona } = Prestamo.parse(req.body ?? {});
            res.status(201).json(logica.prestar(id, persona));
          })
          .delete((req, res) => {
            logica.devolver(Id.parse(req.params).id);
            res.sendStatus(204);
          });

        app.use(() => { throw fallo(404, 'no_existe'); });

        app.use((error, req, res, next) => {
          const malos = error instanceof z.ZodError || error.type === 'entity.parse.failed';
          const { estado = 500, codigo = 'interno' } = malos ? fallo(400, 'datos') : error;
          res.status(estado).json({ error: { codigo } });
        });

        return app;
      }
    prueba: |
      console.error = () => {};
      const libros = new Map([[1, { id: 1, titulo: 'Momo', persona: null }], [2, { id: 2, titulo: 'Rayuela', persona: 'Luis' }]]);
      const servidor = crearApp({ libros }).listen(0);
      await new Promise((r) => setTimeout(r, 30));
      const pide = async (method, ruta, body) => { const r = await fetch(`http://localhost:${servidor.address().port}${ruta}`, { method, body, headers: body ? { 'content-type': 'application/json' } : {} }); const t = await r.text(); let x = t; try { x = JSON.parse(t); } catch { x = t && 'no es JSON'; } console.log(method, ruta, r.status, x?.error?.codigo ?? JSON.stringify(x)); };
      await pide('GET', '/libros?libre=si');
      await pide('POST', '/libros/1/prestamo', '{"persona":" Ana "}');
      await pide('POST', '/libros/1/prestamo', '{"persona":"Eva"}');
      await pide('GET', '/libros?libre=si');
      await pide('DELETE', '/libros/2/prestamo');
      await pide('DELETE', '/libros/2/prestamo');
      await pide('POST', '/libros/2/prestamo', '{}');
      await pide('POST', '/libros/2/prestamo', '{"per');
      await pide('POST', '/libros/9/prestamo', '{"persona":"Eva"}');
      await pide('GET', '/libros?libre=tal');
      await pide('GET', '/nada');
      process.exit();
    salida: "GET /libros?libre=si 200 {\"datos\":[{\"id\":1,\"titulo\":\"Momo\",\"persona\":null}]}\nPOST /libros/1/prestamo 201 {\"id\":1,\"titulo\":\"Momo\",\"persona\":\"Ana\"}\nPOST /libros/1/prestamo 409 prestado\nGET /libros?libre=si 200 {\"datos\":[]}\nDELETE /libros/2/prestamo 204 \"\"\nDELETE /libros/2/prestamo 409 libre\nPOST /libros/2/prestamo 400 datos\nPOST /libros/2/prestamo 400 datos\nPOST /libros/9/prestamo 404 no_existe\nGET /libros?libre=tal 400 datos\nGET /nada 404 no_existe"
    pistas: ['Empieza por la lógica: tres funciones, `listar`, `prestar` y `devolver`, que lanzan errores con `estado` y `codigo`.', 'Las rutas solo validan, llaman y responden. `z.coerce.number()` para el id.', 'Un único manejador: `ZodError` y `entity.parse.failed` son 400 `datos`; si el error trae `estado`, úsalo; si no, 500.']
    bien: '¡Reto superado! Once peticiones y todas cumplen el acuerdo.'
---
## Lo que ya sabes

```fichas
- ['Mudar', 'Una pieza cada vez, con las mismas pruebas.']
- ['Ordenar', 'Rutas, lógica y datos, por tema.']
- ['Reutilizar', 'Una lógica para programas y personas.']
- ['Contarlo', 'OpenAPI desde los esquemas.']
```

## El reto

Un préstamo es interesante porque **no es una tabla más**: es un cambio de estado con normas. No se presta lo prestado ni se devuelve lo libre. Escribe esas normas donde nadie sepa qué es HTTP.

## Llévalo más lejos

- Guarda los libros en SQLite sin tocar las rutas.
- Escribe las pruebas de la lógica sin servidor.
- Genera el `openapi.json` con sus 409.

## En resumen

- El acuerdo con quien usa tu API sobrevive a los frameworks.
- Las normas del negocio no saben de HTTP.
- Una pieza cada vez.
