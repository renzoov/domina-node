---
minutos: 15
intro: 'Es viernes, y alguien quiere desplegar. Cuatro decisiones y un reto: el programa que cambia las copias una a una y sabe arrepentirse.'
resumen: 'Repaso de despliegue de Node.js: imagen, apagado, proxy, integración, dos versiones a la vez y copias, con un reto: un despliegue gradual que vuelve atrás.'
ejercicios:
  - id: viernes
    tipo: elige
    enunciado: '¿Se puede desplegar un viernes por la tarde?'
    opciones: ['Nunca', 'Si despliegas a menudo, en pequeño y sabes volver atrás, es un día más', 'Solo cambios grandes']
    correcta: 1
    bien: 'El miedo al viernes es un síntoma: dice que volver atrás no está ensayado.'
    mal: '¿Qué tendría que pasar para que diera igual el día?'
  - id: codigo502
    tipo: elige
    enunciado: 'Unos pocos 502 en cada despliegue, y nada más. ¿Qué miras?'
    opciones: ['La base de datos', 'El apagado: ¿deja de estar lista y espera antes de cerrar?', 'El certificado']
    correcta: 1
    bien: 'Es la espera del paso 2 de 38.2, la que casi todos olvidan.'
    mal: 'Solo pasa al cambiar de copia. ¿Qué ocurre en ese momento?'
  - id: columna
    tipo: elige
    enunciado: 'El mismo despliegue borra la columna `telefono` y sube el código que ya no la usa. ¿Qué falla?'
    opciones: ['Nada', 'Las copias viejas que siguen atendiendo mientras tanto', 'La integración continua']
    correcta: 1
    bien: 'Primero el código que no la usa. Días después, la columna.'
    mal: 'Durante unos minutos conviven dos versiones.'
  - id: orden
    tipo: orden
    rotulo: 'Ponlo en orden'
    enunciado: 'El camino de un cambio, de tu teclado a la gente.'
    pasos: ['Propuesta de cambio, con sus pruebas', 'Integración: pruebas, tipos y estilo', 'Una imagen con el nombre del commit', 'Migración compatible con lo que está en marcha', 'Copias nuevas, de una en una', 'Encender el interruptor']
    bien: 'Seis pasos, y ninguno a las tres de la mañana.'
    mal: 'La base se amplía antes de que llegue el código que la usa.'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** Escribe `desplegar(copias, version, ops)`. `copias` es una lista de `{ nombre, version }`. Por cada una: `ops.sacar(c)`, `ops.arrancar(c, version)`, y se pregunta `ops.lista(c)` hasta `ops.intentos` veces; si está lista, `c.version = version` y `ops.meter(c)`. Si no llega a estarlo, o algo lanza, **se vuelve atrás**: esa copia y todas las ya cambiadas, de la última a la primera, se sacan, arrancan **su** versión anterior y se meten. Las que ya tienen esa versión se saltan. Devuelve `{ bien, cambiadas }` (nombres; vacía si se volvió atrás). Todas las funciones son asíncronas.'
    inicio: |
      async function desplegar(copias, version, ops) {
        for (const c of copias) {
          await ops.sacar(c);
          await ops.arrancar(c, version);
          c.version = version;
          await ops.meter(c);
        }
        return { bien: true, cambiadas: copias.map((c) => c.nombre) };
      }
    solucion: |
      async function desplegar(copias, version, ops) {
        const tocadas = [];
        const estaLista = async (c) => {
          for (let i = 0; i < ops.intentos; i++) if (await ops.lista(c)) return true;
          return false;
        };
        for (const c of copias) {
          if (c.version === version) continue;
          tocadas.push({ c, anterior: c.version });
          try {
            await ops.sacar(c);
            await ops.arrancar(c, version);
            if (!(await estaLista(c))) throw new Error(`${c.nombre} no está lista`);
            c.version = version;
            await ops.meter(c);
          } catch {
            for (const { c: copia, anterior } of tocadas.reverse()) {
              await ops.sacar(copia);
              await ops.arrancar(copia, anterior);
              copia.version = anterior;
              await ops.meter(copia);
            }
            return { bien: false, cambiadas: [] };
          }
        }
        return { bien: true, cambiadas: tocadas.map(({ c }) => c.nombre) };
      }
    prueba: |
      const escena = async (titulo, versiones, nueva, lista, rompe) => {
        const copias = versiones.map((version, i) => ({ nombre: 'abc'[i], version })), dentro = new Set('abc'.slice(0, versiones.length)), hecho = []; let minimo = 9;
        const mira = () => { minimo = Math.min(minimo, dentro.size); }; let veces = 0;
        const r = await desplegar(copias, nueva, { intentos: 3, sacar: async (c) => { dentro.delete(c.nombre); mira(); }, meter: async (c) => { dentro.add(c.nombre); }, lista: async (c) => lista(c, ++veces), arrancar: async (c, v) => { hecho.push(c.nombre + v); if (rompe === c.nombre + v) throw new Error('uf'); } });
        console.log(`${titulo}:`, r.bien, r.cambiadas.join(''), '|', copias.map((c) => c.version).join(' '), '|', hecho.join(' '), '| siempre atienden', minimo, '| al final', dentro.size);
      };
      await escena('bien', ['1', '1', '1'], '2', () => true);
      await escena('tarda', ['1', '1'], '2', (c, n) => n % 3 === 0);
      await escena('b no llega', ['1', '1', '1'], '2', (c) => c.nombre !== 'b');
      await escena('c revienta', ['1', '0', '1'], '2', () => true, 'c2');
      await escena('ya está', ['2', '1', '2'], '2', () => true);
    salida: "bien: true abc | 2 2 2 | a2 b2 c2 | siempre atienden 2 | al final 3\ntarda: true ab | 2 2 | a2 b2 | siempre atienden 1 | al final 2\nb no llega: false  | 1 1 1 | a2 b2 b1 a1 | siempre atienden 2 | al final 3\nc revienta: false  | 1 0 1 | a2 b2 c2 c1 b0 a1 | siempre atienden 2 | al final 3\nya está: true b | 2 2 2 | b2 | siempre atienden 2 | al final 3"
    pistas: ['Apunta cada copia con su versión **anterior** antes de tocarla: no todas tienen por qué ser la misma.', 'Un solo `try/catch` por copia: «no está lista» también puede ser un error que lanzas tú.', 'Vuelve atrás de la última a la primera, y de una en una: así siempre queda alguien atendiendo.']
    bien: 'Es el corazón de lo que hacen Kubernetes y cualquier plataforma. Cuando la tuya diga «rolling back», ya sabes qué está haciendo.'
---
## Lo que ya sabes

- Se construye una vez; el entorno trae la configuración.
- Al irse: avisar, esperar, cerrar, soltar.
- Una imagen pequeña, sin privilegios y sin secretos.
- El proxy pone HTTPS; tú, la lógica.
- Dos versiones conviven: todo cambio es compatible con el anterior.
- Una copia cuenta cuando la has restaurado.

## El reto

Fíjate en lo que mide la prueba: `siempre atienden`. En ningún momento, ni desplegando ni volviendo atrás, puede faltar más de una copia a la vez.

## Llévalo más lejos

1. Cambia de dos en dos si hay más de seis copias.
2. Tras meter cada copia, espera y mira sus errores: que `ops.errores(c)` también pueda parar el despliegue.
3. ¿Y si falla la vuelta atrás? Decide qué hace tu programa. Pista: parar y avisar a una persona.

## En resumen

- Desplegar tiene que ser aburrido.
- Y volver atrás, ensayado.
- Tu aplicación ya está en internet y se puede cambiar sin miedo. Queda una petición que llega siempre: «¿me lo puedes sacar en PDF, o en Excel?».
