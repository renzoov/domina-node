---
minutos: 14
intro: Bytes, trozos, tanques y tuberías. Si dominas los streams, sabes algo que mucha gente con años de Node evita.
resumen: Autoevaluación y reto de buffers y streams en Node.js, con codificaciones, contrapresión, Transform, pipeline y for await.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Para qué sirve base64?'
    opciones: ['Para cifrar', 'Para llevar bytes donde solo cabe texto', 'Para comprimir']
    correcta: 1
    bien: 'Incluso ocupa un tercio más.'
    mal: 'Ni protege ni ahorra espacio.'
  - id: p2
    tipo: elige
    enunciado: '`write()` devolvió `false`. ¿Qué haces?'
    opciones: ['Escribir el mismo trozo otra vez', 'Esperar a `drain`', 'Cerrar el stream']
    correcta: 1
    bien: 'El trozo ya está guardado. Solo toca esperar.'
    mal: 'Si lo repites, quedará dos veces.'
  - id: p3
    tipo: elige
    enunciado: '¿Por qué `pipeline` y no `pipe`?'
    opciones: ['Es más rápido', 'Si algo falla, cierra todo y te avisa', 'Usa más hilos']
    correcta: 1
    bien: 'Y acepta generadores.'
    mal: 'La velocidad es la misma.'
  - id: p4
    tipo: orden
    rotulo: Sigue la petición
    enunciado: 'Guardar solo los errores de un registro, comprimidos. Ordena las piezas.'
    pasos: ['Leer el archivo por trozos', 'Partir en líneas', 'Dejar pasar los errores', 'Comprimir', 'Escribir el resultado']
    bien: 'Y todas trabajan a la vez.'
    mal: 'No se puede filtrar por líneas antes de tener líneas, ni después de comprimir.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: de CSV a JSON por líneas.** Escribe el generador `aJson(trozos)`: recibe trozos de texto **cortados por cualquier sitio** y entrega una línea JSON por fila, con los nombres de la cabecera.'
    archivos: { ventas.csv: "producto,precio\npan,3\nqueso de cabra,9\nvino,19" }
    inicio: |
      import { createReadStream } from 'node:fs';
      import { pipeline } from 'node:stream/promises';

      async function* aJson(trozos) {
        for await (const trozo of trozos) {
          yield trozo;
        }
      }
    solucion: |
      import { createReadStream } from 'node:fs';
      import { pipeline } from 'node:stream/promises';

      async function* porLineas(trozos) {
        let resto = '';
        for await (const trozo of trozos) {
          const partes = (resto + trozo).split('\n');
          resto = partes.pop();
          yield* partes;
        }
        if (resto) yield resto;
      }

      async function* aJson(trozos) {
        let campos;
        for await (const linea of porLineas(trozos)) {
          const valores = linea.split(',');
          if (!campos) campos = valores;
          else yield JSON.stringify(Object.fromEntries(campos.map((c, i) => [c, valores[i]]))) + '\n';
        }
      }
    prueba: |
      let texto = '';
      await pipeline(createReadStream('ventas.csv', { encoding: 'utf8', highWaterMark: 7 }), aJson, async (r) => { for await (const t of r) texto += t; });
      console.log(texto.trim());
    salida: "{\"producto\":\"pan\",\"precio\":\"3\"}\n{\"producto\":\"queso de cabra\",\"precio\":\"9\"}\n{\"producto\":\"vino\",\"precio\":\"19\"}"
    pistas: ['Divide el problema: primero un generador que convierta trozos en líneas, y luego otro que convierta líneas en JSON.', 'Para las líneas, guarda en `resto` lo que quede después del último salto y júntalo con el trozo siguiente. No olvides entregarlo al final.', 'La primera línea son los nombres. Para las demás: `Object.fromEntries(campos.map((c, i) => [c, valores[i]]))`.']
    bien: '¡Reto superado! Ese programa convierte un archivo de 50 GB sin despeinarse.'
---
## Lo que ya sabes

```fichas
- ['Bytes', '`Buffer`, UTF-8, base64 y hex.']
- ['Trozos', 'Leer, escribir y transformar sin llenar la memoria.']
- ['Unión', '`pipeline` y `for await`, con contrapresión incluida.']
```

## El reto

El archivo llega en trozos de 7 bytes, a propósito. Así se ve:

```texto trozos
"product" "o,preci" "o\npan,3" "\nqueso " "de cabr" "a,9\nvin" "o,19"
```

Y debes entregar un objeto completo por línea. A este formato se le llama **NDJSON**, y es perfecto para datos enormes: cada línea se puede leer sin las demás.

## Llévalo más lejos

- Admite campos entre comillas con comas dentro: `"queso, curado",9`.
- Convierte a número lo que lo parezca.
- Agrega `createGzip()` y guarda el resultado en `ventas.ndjson.gz`.
