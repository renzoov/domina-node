# Prueba técnica del simulador (2026-12-29)

Prototipo, no código de la web. Ejecuta código de Node en el navegador y compara cada resultado con Node 26.15.1 real.

```
npm install
node construye.mjs                     # une el simulador en obrero.js
node en-node.mjs                       # guarda lo que responde Node 26 en esperado.json
node en-navegador.mjs chromium         # o firefox, o webkit; admite un filtro
node repite.mjs webkit 40              # repite los casos sensibles al orden
node servidor.mjs                      # página para un teléfono de la misma red
```

- `sim/bucle.js`: el event loop por fases. `sim/fs.js`: archivos en memoria. `sim/http.js`: servidor, `fetch` y `http.request`. `sim/obrero.js`: une todo, reescribe los módulos y ejecuta.
- **Código ajeno, todo MIT:** `readable-stream` (los streams del propio Node), `events`, `buffer`, `string_decoder`, `path-browserify`, `node-inspect-extracted` (el formato de `console.log`) y `acorn`.
- `node-win-x64` es solo para Windows; en otro sistema, el paquete que corresponda.
- Navegadores, de uno en uno: varios a la vez congelan el PC.
