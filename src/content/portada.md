```editor servidor.mjs pide="GET /hola"
import http from 'node:http';

const servidor = http.createServer((pedido, respuesta) => {
  if (pedido.url === '/hola') {
    respuesta.end('Hola desde Node');
    return;
  }
  respuesta.statusCode = 404;
  respuesta.end('Aquí no hay nada');
});

servidor.listen(3000);
```
