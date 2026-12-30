---
minutos: 15
intro: 'Sin tablas y sin SQL, y aun así el mismo panel. Cuatro preguntas para comprobar que las trampas de MongoDB ya no te pillan.'
resumen: 'Repaso de Mongoose 9 en Node.js: esquemas, validación, subdocumentos, populate, lean e índices, con un reto: el panel de notas de siempre.'
ejercicios:
  - id: donde
    tipo: elige
    enunciado: 'Las direcciones de envío de un usuario: tres o cuatro, y solo se ven en su ficha. ¿Dónde?'
    opciones: ['En su propia colección, con `populate`', 'Dentro del usuario, en una lista']
    correcta: 1
    bien: 'Pocas, suyas, y se leen con él. El caso perfecto para anidar.'
    mal: '¿Se leen juntas? ¿Son de alguien más? ¿Crecen sin fin?'
  - id: puerta
    tipo: elige
    enunciado: '¿Qué se salta `Usuario.updateOne({ _id }, { clave })`, de fábrica?'
    opciones: ['Nada', 'Los *hooks* de `save` y las reglas', 'La conversión de tipos']
    correcta: 1
    bien: 'Convierte tipos, y nada más. `runValidators` arregla la mitad.'
    mal: 'No hay documento. ¿Qué cosas vivían en él?'
  - id: magro
    tipo: elige
    enunciado: 'Ocultas la clave con `transform` en `toJSON`. Alguien añade `.lean()` para ir más rápido. ¿Resultado?'
    opciones: ['Va más rápido, sin más', 'La clave sale en la respuesta', 'Error']
    correcta: 1
    bien: '`lean` no pasa por `toJSON`. Lo secreto se protege con `select: false`.'
    mal: '¿Quién ejecutaba ese `transform`?'
  - id: junta
    tipo: elige
    enunciado: '¿Cuál describe mejor `populate`?'
    opciones: ['Un `JOIN` en la base', 'Otra consulta, con los `_id` agrupados, y un reparto en tu programa', 'Una consulta por documento']
    correcta: 1
    bien: 'Por eso no puedes filtrar notas por el nombre de su persona.'
    mal: 'Recuerda cuántas líneas `Mongo:` salían.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** `panel({ hecha, etiqueta, pagina })`: notas con `id`, `texto`, `persona` (nombre, o `null`) y `etiquetas` (**todas** las suyas, alfabéticas). Filtros opcionales por `hecha` y por `etiqueta`. Por `id`, de dos en dos. Devuelve `{ total, notas }`.'
    base: mongoose
    inicio: |
      import { Nota, cerrar } from './modelos.mjs';

      async function panel({ hecha, etiqueta, pagina = 1 } = {}) {
        const filas = await Nota.find().sort('_id');
        return { total: filas.length, notas: filas };
      }
    solucion: |
      import { Nota, cerrar } from './modelos.mjs';

      async function panel({ hecha, etiqueta, pagina = 1 } = {}) {
        const filtro = {};
        if (hecha !== undefined) filtro.hecha = hecha;
        if (etiqueta) filtro.etiquetas = etiqueta;
        const [filas, total] = await Promise.all([
          Nota.find(filtro).sort('_id').skip((pagina - 1) * 2).limit(2).populate('persona', 'nombre').lean(),
          Nota.countDocuments(filtro),
        ]);
        return { total, notas: filas.map((n) => ({
          id: n._id, texto: n.texto, persona: n.persona?.nombre ?? null, etiquetas: n.etiquetas.toSorted(),
        })) };
      }
    prueba: |
      const log = console.log; console.log = (...a) => String(a[0]).startsWith('Mongo:') || log(...a);
      const ver = async (f) => { const r = await panel(f); console.log(r.total, r.notas.map((n) => `${n.id} ${n.persona} [${n.etiquetas}]`)); };
      await ver();
      await ver({ etiqueta: 'casa', pagina: 2 });
      await ver({ hecha: false, etiqueta: 'casa' });
      await ver({ etiqueta: "o'clock" });
      await cerrar();
    salida: |-
      4 [ '1 Ana [casa]', '2 Ana [casa,urgente]' ]
      3 [ '3 Luis [casa]' ]
      2 [ '2 Ana [casa,urgente]', '3 Luis [casa]' ]
      0 []
    pistas: ['El filtro crece con lo que llega. `{ etiquetas: ''casa'' }` encuentra las listas que la contienen.', '`Promise.all` con la página y `countDocuments(filtro)`.', '`.populate(''persona'', ''nombre'').lean()`, y da forma con `map`.']
    bien: 'El mismo resultado que con cinco ORM de SQL. Las etiquetas no necesitaron ni una consulta.'
---
## Lo que ya sabes

- El esquema **convierte, valida y rellena**, en tu programa.
- `save` pasa por reglas y *hooks*. `updateOne`, no.
- Lo que se lee junto va **dentro**; lo demás, con referencia y `populate`.
- `lean` para leer; índices con igualdad primero y orden después.
- Las agregaciones resumen, y no convierten tipos.
- Transacciones solo entre varios documentos.

## El reto

El mismo panel, por sexta vez, y la primera sin tablas. Las etiquetas viven en la nota, y por eso salen gratis. ¿Qué costaría ahora **renombrar** una etiqueta en toda la aplicación?

## Llévalo más lejos

1. Hazlo con una sola agregación: `$facet` y `$lookup`.
2. Renombra una etiqueta en todas las notas con `updateMany` y `arrayFilters`.
3. Guarda una copia del nombre en cada nota, y escribe lo que hay que hacer cuando alguien se lo cambie.

## En resumen

Mongoose le da a MongoDB lo que no trae: una forma. Es la elección natural en Node cuando tus datos son documentos.

Ya conoces todas las herramientas. Falta lo más difícil: **elegir una**.
