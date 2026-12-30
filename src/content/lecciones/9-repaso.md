---
minutos: 14
intro: Base de datos, claves, compresión y programas de consola, sin un solo paquete. Vamos a juntarlos.
resumen: Autoevaluación y reto de los módulos incluidos en Node.js, con node:sqlite, crypto, zlib, parseArgs, readline y util.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Cómo pasas un dato a una consulta SQL?'
    opciones: ['Con `${dato}` dentro del texto', 'Con `?` y el valor aparte', 'Entre comillas simples']
    correcta: 1
    bien: 'Orden y datos por vías separadas.'
    mal: 'Así abres la puerta a la inyección SQL.'
  - id: p2
    tipo: elige
    enunciado: '¿Por qué no SHA-256 para contraseñas?'
    opciones: ['Es demasiado rápida', 'Es demasiado corta', 'Está rota']
    correcta: 0
    bien: 'Quien robe los datos podría probar millones por segundo.'
    mal: 'Funciona muy bien. Ese es el problema.'
  - id: p3
    tipo: elige
    enunciado: '¿Dónde escribe una herramienta sus avisos?'
    opciones: ['`stdout`', '`stderr`', 'En un archivo']
    correcta: 1
    bien: 'Así no ensucia el resultado al usar `>` o `|`.'
    mal: 'Piensa en `herramienta > resultado.txt`.'
  - id: p4
    tipo: elige
    enunciado: '¿Qué archivo **no** vale la pena comprimir?'
    opciones: ['Un JSON grande', 'Un vídeo MP4', 'Una hoja de estilos']
    correcta: 1
    bien: 'Ya está comprimido.'
    mal: 'El texto repetitivo es justo lo que mejor se comprime.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: `tareas`, tu herramienta de consola.** Escribe `ejecutar(args)`: `agregar <texto>`, `hecha <id>` y `lista` (con `--pendientes` para ver solo esas). Guarda en SQLite y devuelve lo que hay que mostrar.'
    inicio: |
      import { parseArgs } from 'node:util';
      import { DatabaseSync } from 'node:sqlite';

      const db = new DatabaseSync(':memory:');
      db.exec('CREATE TABLE tareas (id INTEGER PRIMARY KEY, texto TEXT NOT NULL, hecha INTEGER NOT NULL DEFAULT 0) STRICT');

      function ejecutar(args) {
        return '';
      }
    solucion: |
      import { parseArgs } from 'node:util';
      import { DatabaseSync } from 'node:sqlite';

      const db = new DatabaseSync(':memory:');
      db.exec('CREATE TABLE tareas (id INTEGER PRIMARY KEY, texto TEXT NOT NULL, hecha INTEGER NOT NULL DEFAULT 0) STRICT');

      function ejecutar(args) {
        const { values, positionals: [orden, ...resto] } = parseArgs({
          args,
          options: { pendientes: { type: 'boolean', short: 'p' } },
          allowPositionals: true,
        });

        if (orden === 'agregar') {
          const { lastInsertRowid } = db.prepare('INSERT INTO tareas (texto) VALUES (?)').run(resto.join(' '));
          return `agregada ${lastInsertRowid}`;
        }
        if (orden === 'hecha') {
          const { changes } = db.prepare('UPDATE tareas SET hecha = 1 WHERE id = ?').run(Number(resto[0]));
          return changes ? `hecha ${resto[0]}` : `no existe ${resto[0]}`;
        }
        if (orden === 'lista') {
          const filas = db.prepare(`SELECT * FROM tareas ${values.pendientes ? 'WHERE hecha = 0' : ''} ORDER BY id`).all();
          return filas.map((t) => `${t.hecha ? '✔' : '·'} ${t.id} ${t.texto}`).join('\n');
        }
        return `no conozco la orden ${orden}`;
      }
    prueba: |
      for (const l of ['agregar comprar pan', 'agregar llamar', 'hecha 1', 'hecha 9', 'lista', 'lista -p', 'bailar']) console.log(ejecutar(l.split(' ')));
    salida: "agregada 1\nagregada 2\nhecha 1\nno existe 9\n✔ 1 comprar pan\n· 2 llamar\n· 2 llamar\nno conozco la orden bailar"
    pistas: ['`parseArgs({ args, options: { pendientes: { type: "boolean", short: "p" } }, allowPositionals: true })`. El primer dato suelto es la orden.', 'Para saber si la tarea existía, mira `changes` en lo que devuelve `run`.', 'Cada línea de la lista: ``${t.hecha ? "✔" : "·"} ${t.id} ${t.texto}``. Únelas con `join("\n")`.']
    bien: '¡Reto superado! Ponle `process.argv.slice(2)`, un archivo en vez de `:memory:`, y ya es una herramienta real.'
---
## Lo que ya sabes

```fichas
- ['Guardar', 'SQLite, con `?` y transacciones.']
- ['Proteger', 'Huellas, contraseñas, firmas y cifrado.']
- ['Conversar', 'Opciones, preguntas y color.']
```

## El reto

Así se verá desde la terminal:

```texto terminal
$ tareas agregar comprar pan
agregada 1
$ tareas hecha 1
hecha 1
$ tareas lista
✔ 1 comprar pan
· 2 llamar
```

## Llévalo más lejos

- Pon en verde las hechas con `styleText`.
- Agrega `exportar`, que guarde todo en `tareas.json.gz`.
- Si ejecutan `tareas` sin nada, pregunta qué quieren hacer.
- Conviértela en un ejecutable y compártela.
