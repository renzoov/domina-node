---
minutos: 15
intro: El último reto de la línea. Un contrato, dos funciones y los bytes en medio, sin más red que un par de líneas tuyas.
resumen: Autoevaluación y reto de gRPC en Node.js, con un contrato, códigos de error, límite de tiempo y mensajes binarios de ida y vuelta.
ejercicios:
  - id: p1
    tipo: elige
    enunciado: '¿Qué viaja en los bytes?'
    opciones: ['Los nombres de los campos', 'Los números de los campos', 'El contrato entero']
    correcta: 1
    bien: 'Por eso no se reciclan.'
    mal: 'Los nombres se quedan en el contrato.'
  - id: p2
    tipo: elige
    enunciado: '¿Qué va en **todas** las llamadas?'
    opciones: ['Un reintento', 'Un `deadline`', 'Un flujo']
    correcta: 1
    bien: 'Sin él, un servicio atascado atasca a los demás.'
    mal: '¿Qué pasa si nadie contesta?'
  - id: p3
    tipo: elige
    enunciado: 'Una API para clientes de internet que usan `curl`.'
    opciones: ['gRPC directo', 'REST por fuera, con gRPC por dentro si te hace falta', 'gRPC-Web']
    correcta: 1
    bien: 'O Connect, que también se entiende con `curl`.'
    mal: '¿Puede `curl` leer Protocol Buffers?'
  - id: p4
    tipo: elige
    enunciado: 'Quitas un campo. ¿Qué dejas en su lugar?'
    opciones: ['Nada', '`reserved` con su número', 'Un comentario']
    correcta: 1
    bien: 'Así nadie lo reutiliza por accidente.'
    mal: 'Dentro de un año, alguien verá un número libre…'
  - id: reto
    tipo: funciona
    enunciado: '**Reto: un gRPC de bolsillo.** Con el contrato `Almacen` ya cargado, escribe: `crearServidor(servicio, manejadores)`, que devuelve `async (metodo, bytes)` → `{ code: 0, bytes }` o `{ code, details }` (método desconocido: 12 con `"No existe <metodo>"`; error con `code` numérico: el suyo; otro: 13 y `"Error interno"`); y `crearCliente(servicio, transporte, { ms })`, con una función por `rpc` que codifica la petición, llama a `transporte(metodo, bytes)` y decodifica la respuesta con sus valores por defecto. Si `code` no es 0, lanza un `Error` con `code`; si pasan `ms` sin respuesta, uno con `code` 4 y mensaje `"Tiempo agotado"`.'
    inicio: |
      import protobuf from 'protobufjs';

      const { root } = protobuf.parse(`
        syntax = "proto3";
        service Almacen {
          rpc Reservar (ReservarRequest) returns (Reserva);
          rpc Contar (ContarRequest) returns (Cuenta);
        }
        message ReservarRequest { string producto = 1; int32 cantidad = 2; }
        message Reserva { int32 id = 1; int32 quedan = 2; }
        message ContarRequest { string producto = 1; }
        message Cuenta { int32 hay = 1; }
      `);
      const Almacen = root.lookupService('Almacen').resolveAll();
      // Almacen.methods.Reservar.resolvedRequestType y .resolvedResponseType son los mensajes

      function crearServidor(servicio, manejadores) {
      }

      function crearCliente(servicio, transporte, { ms = 1000 } = {}) {
      }
    solucion: |
      import protobuf from 'protobufjs';

      const { root } = protobuf.parse(`
        syntax = "proto3";
        service Almacen {
          rpc Reservar (ReservarRequest) returns (Reserva);
          rpc Contar (ContarRequest) returns (Cuenta);
        }
        message ReservarRequest { string producto = 1; int32 cantidad = 2; }
        message Reserva { int32 id = 1; int32 quedan = 2; }
        message ContarRequest { string producto = 1; }
        message Cuenta { int32 hay = 1; }
      `);
      const Almacen = root.lookupService('Almacen').resolveAll();

      const escribe = (tipo, dato) => tipo.encode(tipo.fromObject(dato)).finish();
      const lee = (tipo, bytes) => tipo.toObject(tipo.decode(bytes), { defaults: true });

      function crearServidor(servicio, manejadores) {
        return async (metodo, bytes) => {
          const rpc = Object.hasOwn(servicio.methods, metodo) && servicio.methods[metodo];
          if (!rpc || !manejadores[metodo]) return { code: 12, details: `No existe ${metodo}` };
          try {
            const dato = await manejadores[metodo](lee(rpc.resolvedRequestType, bytes));
            return { code: 0, bytes: escribe(rpc.resolvedResponseType, dato) };
          } catch (error) {
            return Number.isInteger(error?.code)
              ? { code: error.code, details: error.message }
              : { code: 13, details: 'Error interno' };
          }
        };
      }

      function crearCliente(servicio, transporte, { ms = 1000 } = {}) {
        const fallo = (code, mensaje) => Object.assign(new Error(mensaje), { code });

        const llama = (nombre, rpc) => async (datos) => {
          let reloj;
          const plazo = new Promise((_, falla) => {
            reloj = setTimeout(() => falla(fallo(4, 'Tiempo agotado')), ms);
          });
          try {
            const r = await Promise.race([transporte(nombre, escribe(rpc.resolvedRequestType, datos)), plazo]);
            if (r.code !== 0) throw fallo(r.code, r.details);
            return lee(rpc.resolvedResponseType, r.bytes);
          } finally {
            clearTimeout(reloj);
          }
        };
        return Object.fromEntries(Object.entries(servicio.methods).map(([n, rpc]) => [n, llama(n, rpc)]));
      }
    prueba: |
      const hay = { pan: 5 }; let id = 0;
      const servidor = crearServidor(Almacen, { Reservar: async ({ producto, cantidad }) => { if (producto === 'roto') throw new TypeError('clave 1234'); if (producto === 'lento') await new Promise((r) => setTimeout(r, 300)); if (!(hay[producto] >= cantidad)) throw Object.assign(new Error('No queda'), { code: 9 }); hay[producto] -= cantidad; return { id: ++id, quedan: hay[producto] }; }, Contar: ({ producto }) => ({ hay: hay[producto] ?? 0 }) });
      const pesos = [], c = crearCliente(Almacen, (m, b) => { if (!(b instanceof Uint8Array)) throw new Error('eso no son bytes'); pesos.push(b.length); return servidor(m, b); }, { ms: 80 });
      const ve = async (p) => console.log(await p.catch((e) => [e.code, e.message]));
      await ve(c.Reservar({ producto: 'pan', cantidad: 5 })); await ve(c.Contar({ producto: 'pan' })); await ve(c.Reservar({ producto: 'pan', cantidad: 1 })); await ve(c.Reservar({ producto: 'roto' })); await ve(c.Reservar({ producto: 'lento', cantidad: 1 }));
      console.log(await servidor('Volar', new Uint8Array()), await servidor('toString', new Uint8Array()), pesos);
    salida: "{ id: 1, quedan: 0 }\n{ hay: 0 }\n[ 9, 'No queda' ]\n[ 13, 'Error interno' ]\n[ 4, 'Tiempo agotado' ]\n{ code: 12, details: 'No existe Volar' } { code: 12, details: 'No existe toString' } [ 7, 5, 7, 6, 9 ]"
    pistas: ['Dos ayudas para todo: `tipo.encode(tipo.fromObject(dato)).finish()` escribe, y `tipo.toObject(tipo.decode(bytes), { defaults: true })` lee.', 'En el servidor: buscar el `rpc`, leer con `resolvedRequestType`, llamar, escribir con `resolvedResponseType`, y todo ello en un `try`.', 'El límite: `Promise.race([transporte(…), plazo])`, con `clearTimeout` en un `finally`.']
    bien: '¡Reto superado, y línea terminada! Lo que falta para ser gRPC es HTTP/2 y mucha paciencia de otras personas.'
---
## Lo que ya sabes

```fichas
- ['El contrato', 'Funciones y mensajes, con números que no se tocan.']
- ['Los bytes', 'Etiqueta y valor. Los ceros no viajan.']
- ['La llamada', 'Un código, un plazo y, si hace falta, un flujo.']
- ['El reparto', 'REST por fuera, gRPC por dentro.']
```

## El reto

Vas a unir las piezas: un contrato, un cliente que parece local, bytes en medio y un servidor. Los números de la última lista son lo que pesó cada petición. `{"producto":"pan","cantidad":5}` son 31 letras en JSON; aquí, **7 bytes**.

## Llévalo más lejos

- Pon `node:http` de transporte: `POST /Almacen/Reservar` con los bytes en el cuerpo.
- Añade metadatos e interceptores.
- Escribe la misma API de notas en REST, GraphQL y gRPC, y compara cuánto tocas para añadir un campo.

## En resumen

- Con esto terminas la línea 2: Express, Fastify, Hono, GraphQL, tiempo real y gRPC.
- Todos son bordes. Tu lógica vive en el centro y no los conoce.
- Elige el más simple que resuelva tu problema de hoy.
