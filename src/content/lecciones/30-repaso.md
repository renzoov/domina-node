---
minutos: 15
intro: 'El que más distinto piensa. Si has entendido la mesa de trabajo, lo demás viene solo. Cuatro preguntas y el panel de siempre.'
resumen: 'Repaso de MikroORM 7 en Node.js: unidad de trabajo, flush, mapa de identidad, contexto por petición y colecciones, con un reto: un panel.'
ejercicios:
  - id: donde
    tipo: elige
    enunciado: 'Una función `renombrar(nota, texto)` cambia el texto. ¿Debe llamar a `flush`?'
    opciones: ['Sí, para que se guarde', 'No: lo llama quien sabe que la operación ha terminado']
    correcta: 1
    bien: 'Así se puede usar junto a otros cambios, y todo va en una transacción.'
    mal: '¿Y si quien la llama tiene que cambiar tres cosas más?'
  - id: vacia
    tipo: elige
    enunciado: '`nota.etiquetas.length` lanza `not initialized`. ¿Qué significa?'
    opciones: ['La nota no tiene etiquetas', 'No las has pedido: no se sabe', 'La tabla no existe']
    correcta: 1
    bien: '«No lo sé» y «no hay» son respuestas distintas.'
    mal: 'Si no tuviera, `length` sería 0.'
  - id: comparte
    tipo: elige
    enunciado: 'Un trabajo de una cola procesa 10 000 pedidos con el mismo `em`. Cada vez va más lento. ¿Por qué?'
    opciones: ['PostgreSQL se cansa', 'El `em` recuerda todo lo leído, y cada `flush` lo repasa', 'Faltan índices']
    correcta: 1
    bien: 'Un `fork()` por pedido, o `clear()` cada cierto número.'
    mal: '¿Qué guarda el `em` de cada objeto que lee?'
  - id: directo
    tipo: elige
    enunciado: '¿Cuál se salta los ganchos y los objetos ya leídos?'
    opciones: ['`em.assign` y `flush`', '`em.nativeUpdate`', '`em.remove` y `flush`']
    correcta: 1
    bien: 'Va directa. Rápida, y sin que tus objetos se enteren.'
    mal: 'Busca la que no pasa por la mesa de trabajo.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** `panel(em, { hecha, etiqueta, pagina })`: notas con `id`, `texto`, `persona` (nombre) y `etiquetas` (**todas** las suyas, alfabéticas). Filtros opcionales por `hecha` y por nombre de `etiqueta`. Por `id`, de dos en dos. Devuelve `{ total, notas }`.'
    base: mikro
    inicio: |
      import { orm } from './orm.mjs';
      import { Nota } from './entidades.mjs';

      async function panel(em, { hecha, etiqueta, pagina = 1 } = {}) {
        const [filas, total] = await em.findAndCount(Nota, {}, { orderBy: { id: 'asc' } });
        return { total, notas: filas };
      }
    solucion: |
      import { orm } from './orm.mjs';
      import { Nota } from './entidades.mjs';

      async function panel(em, { hecha, etiqueta, pagina = 1 } = {}) {
        const filtro = {};
        if (hecha !== undefined) filtro.hecha = hecha;
        if (etiqueta) filtro.etiquetas = { nombre: etiqueta };
        const [filas, total] = await em.findAndCount(Nota, filtro, {
          populate: ['persona', 'etiquetas'], orderBy: { id: 'asc' }, limit: 2, offset: (pagina - 1) * 2,
        });
        return { total, notas: filas.map((n) => ({
          id: n.id, texto: n.texto, persona: n.persona?.nombre ?? null,
          etiquetas: n.etiquetas.getItems().map((e) => e.nombre).sort(),
        })) };
      }
    prueba: |
      const log = console.log; let veces = 0; console.log = (...a) => (String(a[0]).startsWith('SQL') ? veces++ : log(...a));
      const ver = async (f) => { const r = await panel(orm.em.fork(), f); console.log(r.total, r.notas.map((n) => `${n.id} ${n.persona} [${n.etiquetas}]`)); };
      await ver();
      await ver({ etiqueta: 'casa', pagina: 2 });
      await ver({ hecha: false, etiqueta: 'casa' });
      await ver({ etiqueta: "o'clock" });
      await orm.close();
    salida: |-
      4 [ '1 Ana [casa]', '2 Ana [casa,urgente]' ]
      3 [ '3 Luis [casa]' ]
      2 [ '2 Ana [casa,urgente]', '3 Luis [casa]' ]
      0 []
    pistas: ['Un filtro que crece con lo que llega. La etiqueta: `filtro.etiquetas = { nombre: etiqueta }`.', '`populate: [''persona'', ''etiquetas'']` en `findAndCount`.', 'Las etiquetas son una colección: `n.etiquetas.getItems().map(…)`.']
    bien: 'Sin subconsulta y sin perder etiquetas. Es el panel más corto de los cinco.'
---
## Lo que ya sabes

- Lees, cambias objetos y haces **un** `flush`.
- `flush` compara, ordena, agrupa, y es una transacción.
- Un `em` por petición: `RequestContext` o `fork()`.
- Las colecciones distinguen «no lo sé» de «no hay».
- El filtro elige notas; `populate` trae la relación entera.
- `native…` va directa, y sin red.
- Detecta renombrados: léelos.

## El reto

El quinto ejercicio. Compáralo con tu versión de TypeORM o de Sequelize, donde hizo falta una subconsulta a mano. ¿Qué sabe MikroORM que ellos no?

## Llévalo más lejos

1. Cámbialo a `findByCursor`, y devuelve `siguiente` en lugar de `total`.
2. Añade un filtro con nombre que limite siempre a una persona.
3. Usa `fields` para no traer el correo de la base.

## En resumen

MikroORM pide aprender una idea nueva. A cambio, el código de negocio queda limpio: objetos que cambian y un `flush` al final.

Hasta aquí, tablas. En la próxima sección, el ORM que no tiene tablas: Mongoose, para MongoDB.
