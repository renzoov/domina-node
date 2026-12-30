---
minutos: 14
intro: 'Cuatro decisiones que se toman al empezar un proyecto y se pagan durante años. Y un reto: un guardián que lo revisa todo antes de cada commit.'
resumen: 'Repaso de cómo organizar un proyecto de Node.js: carpetas, configuración, revisión, TypeScript y dependencias, con un reto: un programa que revisa el proyecto.'
ejercicios:
  - id: donde
    tipo: elige
    enunciado: 'Una función calcula el IVA de un pedido. La usan los pedidos y las facturas. ¿Dónde vive?'
    opciones: ['En `comun/utils.mjs`', 'En `pedidos/`, y las facturas la piden por su puerta; o en `impuestos/`, si crece', 'Copiada en las dos']
    correcta: 1
    bien: 'El IVA sabe de tu negocio, así que no es `comun/`.'
    mal: '`comun/` es para lo que no sabe nada de tu negocio.'
  - id: arranque
    tipo: elige
    enunciado: '¿Qué prefieres que pase si falta `STRIPE_CLAVE` en producción?'
    opciones: ['Que arranque y avise en el registro', 'Que no arranque', 'Que use la clave de pruebas']
    correcta: 1
    bien: 'El despliegue falla, la versión anterior sigue, y nadie paga sin cobrar.'
    mal: '¿Cuándo quieres enterarte: al desplegar o cuando alguien vaya a pagar?'
  - id: tipos
    tipo: elige
    enunciado: 'Todo el proyecto está en TypeScript con `strict`. ¿Sigues validando el cuerpo de las peticiones?'
    opciones: ['No: ya tiene tipos', 'Sí: los tipos no existen cuando llega la petición']
    correcta: 1
    bien: 'Los tipos vigilan tu código. El esquema, lo que llega de fuera.'
    mal: '¿Qué queda de los tipos cuando Node ejecuta el programa?'
  - id: mayor
    tipo: elige
    enunciado: 'Hay que pasar cuatro paquetes a su siguiente versión mayor. ¿Cómo?'
    opciones: ['Los cuatro juntos, para terminar antes', 'De uno en uno, cada cual con sus pruebas y su commit']
    correcta: 1
    bien: 'Si algo se rompe, ya sabes quién fue. Y se deshace solo ese.'
    mal: 'Si mañana falla algo, ¿cuál de los cuatro fue?'
  - id: reto
    tipo: funciona
    enunciado: '**Reto.** Escribe `revisar(archivos)`. Recibe un objeto `{ ruta: contenido }` y devuelve una lista ordenada de avisos: `RUTA: usa process.env` si un archivo de `src/` que no es `src/config.mjs` lo usa; `RUTA: importa X de Y` si un `import` relativo entra en otra carpeta de `src` sin pasar por su `index.mjs` (`comun/` está permitida; X es el archivo y Y la carpeta); y `.env: no debe estar en Git` si está `.env`. Los comentarios `//` no cuentan.'
    inicio: |
      import { posix as path } from 'node:path';

      function revisar(archivos) {
        const avisos = [];
        return avisos.sort();
      }
    solucion: |
      import { posix as path } from 'node:path';

      function revisar(archivos) {
        const avisos = [];
        if ('.env' in archivos) avisos.push('.env: no debe estar en Git');
        for (const [ruta, texto] of Object.entries(archivos)) {
          if (!ruta.startsWith('src/')) continue;
          const codigo = texto.replace(/(^|\s)\/\/.*/g, '');
          if (ruta !== 'src/config.mjs' && /\bprocess\.env\b/.test(codigo)) avisos.push(`${ruta}: usa process.env`);
          const mia = ruta.split('/').length > 2 ? ruta.split('/')[1] : null;
          for (const [, a] of codigo.matchAll(/from '(\.[^']+)'/g)) {
            const [, carpeta, ...resto] = path.join(path.dirname(ruta), a).split('/');
            if (!resto.length || carpeta === mia || carpeta === 'comun' || resto.join('/') === 'index.mjs') continue;
            avisos.push(`${ruta}: importa ${resto.join('/')} de ${carpeta}`);
          }
        }
        return avisos.sort();
      }
    prueba: |
      console.log(revisar({
        '.env': 'CLAVE=1',
        'src/config.mjs': 'export const p = process.env.PORT;',
        'src/app.mjs': "import { rutas } from './notas/index.mjs';\nimport { p } from './config.mjs';",
        'src/notas/logica.mjs': "import { q } from '../comun/base.mjs';\nimport { n } from '../personas/datos.mjs';\n// antes: process.env.X",
        'src/notas/index.mjs': "export * from './logica.mjs';",
        'src/correo/enviar.mjs': "import { p } from '../config.mjs';\nconst u = process.env.SMTP_URL; // aquí no",
        'pruebas/x.mjs': 'process.env.X = 1',
      }).join('\n'));
      console.log(revisar({ 'src/a/b.mjs': "import x from './c.mjs';" }).length);
    salida: ".env: no debe estar en Git\nsrc/correo/enviar.mjs: usa process.env\nsrc/notas/logica.mjs: importa datos.mjs de personas\n0"
    pistas: ['Quita primero los comentarios: `texto.replace(/(^|\s)\/\/.*/g, '''')`. Así no rompes los `https://`.', 'La ruta real del `import` es `path.join(path.dirname(ruta), destino)`. Pártela por `/`: la segunda pieza es la carpeta.', 'Si después de `src/` solo queda un archivo, como `src/config.mjs`, no hay carpeta que respetar: sáltalo.']
    bien: 'Ponlo en `.githooks/pre-commit` y tus reglas se cumplirán también los viernes por la tarde.'
---
## Lo que ya sabes

- Las carpetas siguen a las **funcionalidades**. Cada una tiene su puerta.
- La configuración se lee una vez, se valida y, si falta algo, el programa **no arranca**.
- El formato lo pone una máquina, y el revisor busca errores.
- Node ejecuta TypeScript; `tsc --noEmit` lo revisa; un esquema comprueba lo que llega.
- Una dependencia es un compromiso: pocas, al día y con salida.

## El reto

Tres de esas reglas, convertidas en un programa de veinte líneas. Es lo que distingue a un proyecto ordenado de uno que lo fue.

## Llévalo más lejos

1. Añade un aviso para las dependencias de `package.json` que ningún archivo importa.
2. Detecta los círculos entre carpetas: `a` usa `b`, y `b` usa `a`.
3. Aplícalo a un proyecto tuyo. Apunta cuántos avisos salen hoy y míralo dentro de un mes.

## En resumen

- Un proyecto ordenado se nota al cambiarlo, no al mirarlo.
- Lo que se puede comprobar con una máquina no se discute en una revisión.
- Lo siguiente es la red que permite tocar todo esto sin miedo: las **pruebas**.
