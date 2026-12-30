---
minutos: 12
intro: Leer, guardar, buscar y no perder nada. Con eso ya puedes hacer herramientas útiles de verdad.
resumen: Autoevaluación y reto sobre archivos en Node.js, con lectura, rutas, carpetas, patrones, guardado seguro y códigos de error.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Qué función **no** borra lo que ya tenía el archivo?'
    opciones: ['`writeFile`', '`appendFile`', 'Las dos lo borran']
    correcta: 1
    bien: 'Agrega al final.'
    mal: '*Append* significa agregar.'
  - id: p2
    tipo: elige
    enunciado: 'Tu paquete trae una plantilla junto a su código. ¿Cómo la encuentras siempre?'
    opciones: ['`"./plantilla.txt"`', '`path.join(import.meta.dirname, "plantilla.txt")`', '`process.cwd() + "/plantilla.txt"`']
    correcta: 1
    bien: 'No depende de desde dónde lo ejecuten.'
    mal: 'Esa cuenta desde la carpeta de quien lo ejecuta.'
  - id: p3
    tipo: elige
    enunciado: 'Escribes en `logs/hoy.txt` y sale `ENOENT`. ¿Por qué?'
    opciones: ['El archivo no existe todavía', 'No existe la carpeta `logs`', 'Falta `utf8`']
    correcta: 1
    bien: '`writeFile` crea archivos, no carpetas.'
    mal: 'Que el archivo no exista es normal al escribir.'
  - id: p4
    tipo: elige
    enunciado: '¿Por qué el temporal va en la misma carpeta que el original?'
    opciones: ['Para encontrarlo', 'Para que `rename` sea instantáneo', 'Por costumbre']
    correcta: 1
    bien: 'Entre discos distintos no se puede renombrar.'
    mal: 'Recuerda `EXDEV`.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: el ordenador de descargas.** Mueve cada archivo de `descargas/` a una subcarpeta según su terminación, sin el punto y en minúsculas. Los que no tengan, a `otros`. No toques las carpetas que ya haya.'
    archivos: { descargas/playa.JPG: 'a', descargas/sol.jpg: 'b', descargas/tarea.pdf: 'c', descargas/LEEME: 'd', descargas/viejos/x.txt: 'e' }
    inicio: |
      import { readdir, mkdir, rename } from 'node:fs/promises';
      import path from 'node:path';

      async function ordenar(carpeta) {

      }
    solucion: |
      import { readdir, mkdir, rename } from 'node:fs/promises';
      import path from 'node:path';

      async function ordenar(carpeta) {
        for (const cosa of await readdir(carpeta, { withFileTypes: true })) {
          if (!cosa.isFile()) continue;
          const tipo = path.extname(cosa.name).slice(1).toLowerCase() || 'otros';
          await mkdir(path.join(carpeta, tipo), { recursive: true });
          await rename(path.join(carpeta, cosa.name), path.join(carpeta, tipo, cosa.name));
        }
      }
    prueba: |
      await ordenar('descargas');
      const todo = await readdir('descargas', { recursive: true });
      console.log(todo.map((f) => f.split(path.sep).join('/')).filter((f) => f.includes('/')).sort().join('\n'));
    salida: "jpg/playa.JPG\njpg/sol.jpg\notros/LEEME\npdf/tarea.pdf\nviejos/x.txt"
    pistas: ['Lista con `{ withFileTypes: true }` y sáltate lo que no sea archivo.', 'La terminación: `path.extname(nombre).slice(1).toLowerCase() || "otros"`.', 'Crea la carpeta con `mkdir(…, { recursive: true })` y mueve con `rename(origen, destino)`.']
    bien: '¡Reto superado! Pruébalo en una **copia** de tu carpeta de descargas.'
---
## Lo que ya sabes

```fichas
- ['Contenido', '`readFile`, `writeFile`, `appendFile` y JSON.']
- ['Lugar', '`path`, `import.meta.dirname` y `glob`.']
- ['Seguridad', 'Temporal, `rename` y `error.code`.']
```

## El reto

Una carpeta de descargas desordenada debe acabar así:

```texto antes y después
descargas/                 descargas/
├── playa.JPG              ├── jpg/   playa.JPG, sol.jpg
├── sol.jpg                ├── pdf/   tarea.pdf
├── tarea.pdf      →       ├── otros/ LEEME
├── LEEME                  └── viejos/ x.txt
└── viejos/
```

## Llévalo más lejos

- Si ya hay un archivo con ese nombre en el destino, no lo pises: agrega `(2)`.
- Añade una opción `--simular` que solo escriba lo que haría.
- Vigila la carpeta y ordena cada archivo que llegue.
