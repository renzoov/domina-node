import { cierto, enCarpeta, igual } from './ayuda.mjs';
import { empaqueta, ficha, instala } from './paquete.mjs';
export default [
  ['El nombre lleva tu usuario delante, y ya no es privado', () => { const p = ficha(); cierto(/^@[a-z0-9-]+\/[a-z0-9._-]+$/.test(p.name), `«${p.name}» debe tener la forma @tu-usuario/duracion`); cierto(!p.private, 'Con "private": true, npm se niega a publicarlo'); }],
  ['La versión empieza en 1.0.0, y dice qué es, su licencia y su Node', () => { const p = ficha(); cierto(/^1\.\d+\.\d+$/.test(p.version), `Lo primero que se publica en serio es la 1.0.0, y pone ${p.version}`); for (const c of ['description', 'license', 'repository']) cierto(p[c], `Falta «${c}»`); cierto(p.engines?.node, 'Falta engines.node'); }],
  ['Un paquete con ámbito se publica en abierto', () => igual(ficha().publishConfig?.access, 'public', 'publishConfig.access debe ser')],
  ['Dentro va lo justo: ni pruebas, ni demo', () => enCarpeta((d) => { const f = Object.keys(empaqueta(d)); cierto(f.includes('src/index.js') && f.includes('README.md'), `Faltan src/index.js o README.md. Hay: ${f.join(', ')}`); igual(f.filter((x) => !['package.json', 'README.md', 'LICENSE', 'CHANGELOG.md', 'src/index.js', 'src/index.d.ts'].includes(x)), [], 'Archivos de más'); })],
  ['Instalado en otro proyecto, funciona', () => enCarpeta((d) => { const r = instala(d, empaqueta(d), "import { aMs, aTexto } from 'PAQUETE'; console.log(aTexto(aMs('90m')));"); igual([r.codigo, r.sale], [0, '1h 30m']); })],
  ['Solo hay una entrada: lo de dentro no se puede importar', () => enCarpeta((d) => { const r = instala(d, empaqueta(d), "import 'PAQUETE/src/index.js';"); cierto(/ERR_PACKAGE_PATH_NOT_EXPORTED/.test(r.error), 'Se puede importar src/index.js desde fuera. Falta «exports»'); })],
];
