import { existsSync, readFileSync } from 'node:fs';
import { cierto, enCarpeta, igual, trae } from './ayuda.mjs';
import { empaqueta, ficha } from './paquete.mjs';
const F = '.github/workflows/publicar.yml', flujo = () => { cierto(existsSync(F), `Falta ${F}`); return readFileSync(F, 'utf8').replace(/(^|\s)#.*$/gm, ''); };
// Con el reto del final hecho, tu paquete ya va por la 1.2.0
const reto = () => existsSync('src/index.d.ts') && /idioma\?/.test(readFileSync('src/index.d.ts', 'utf8'));
export default [
  ['`aTexto(ms, { largo: true })` escribe las palabras', async () => { const f = await trae('src/index.js', 'aTexto'); igual([f(5_400_000, { largo: true }), f(86_401_000, { largo: true }), f(0, { largo: true })], ['1 hora 30 minutos', '1 día 1 segundo', '0 milisegundos']); igual(f(5_400_000), '1h 30m', 'Sin la opción, debe seguir saliendo'); }],
  ['Los tipos también lo saben', () => cierto(/largo\?\s*:\s*boolean/.test(existsSync('src/index.d.ts') ? readFileSync('src/index.d.ts', 'utf8') : ''), 'En index.d.ts falta «largo?: boolean»')],
  ['Es algo nuevo que no rompe nada: 1.1.0', () => igual(ficha().version, reto() ? '1.2.0' : '1.1.0', 'version debe ser')],
  ['`CHANGELOG.md` lo cuenta, con lo nuevo arriba', () => enCarpeta((d) => { const t = empaqueta(d)['CHANGELOG.md']; cierto(t, 'Falta CHANGELOG.md, o no está en «files»'); igual([...t.matchAll(/^## (\d+\.\d+\.\d+)/gm)].map((m) => m[1]), [...(reto() ? ['1.2.0'] : []), '1.1.0', '1.0.0'], 'Los títulos «## versión» deben ser'); })],
  ['El flujo prueba antes de publicar', () => { const t = flujo(), a = t.search(/npm (run )?test\b/), b = t.search(/npm publish\b/); cierto(a >= 0 && b > a, 'Debe ejecutar «npm test» y, después, «npm publish»'); }],
  ['Publica sin ninguna clave guardada', () => { const t = flujo(); cierto(/id-token:\s*write/.test(t), 'Falta el permiso «id-token: write»'); cierto(!/NPM_TOKEN|NODE_AUTH_TOKEN|_authToken/.test(t), 'No hace falta ninguna clave de npm: quítala'); }],
  ['Solo se pone en marcha con una etiqueta de versión', () => { const t = flujo(); cierto(/tags:/.test(t) && /v\*/.test(t), 'Debe arrancar con las etiquetas «v*»'); cierto(!/branches:|pull_request/.test(t), 'No debe publicar con cada cambio'); }],
];
