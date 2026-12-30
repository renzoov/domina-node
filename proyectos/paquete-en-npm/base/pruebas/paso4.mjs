import { cierto, enCarpeta, igual } from './ayuda.mjs';
import { empaqueta, ficha, instala } from './paquete.mjs';
const entrada = () => ficha().exports?.['.'] ?? ficha().exports, tipos = (a) => a['src/index.d.ts'] ?? '';
export default [
  ['`src/index.d.ts` va dentro del paquete', () => enCarpeta((d) => cierto(tipos(empaqueta(d)), 'No está src/index.d.ts: ¿existe, y está en «files»?'))],
  ['`exports` dice dónde están los tipos, y van primero', () => { const e = entrada(); igual(e?.types, './src/index.d.ts', 'exports → types debe ser'); igual(Object.keys(e)[0], 'types', 'La primera condición debe ser'); igual(e.default, './src/index.js', 'exports → default debe ser'); }],
  ['Declara `aMs` y `aTexto`, con lo que reciben y lo que devuelven', () => enCarpeta((d) => { const t = tipos(empaqueta(d)); cierto(/export\s+(declare\s+)?function\s+aMs\s*\(\s*\w+\s*:\s*string\s*\)\s*:\s*number/.test(t), 'aMs recibe un string y devuelve un number'); cierto(/export\s+(declare\s+)?function\s+aTexto\s*\(\s*\w+\s*:\s*number\b[^)]*\)\s*:\s*string/.test(t), 'aTexto recibe un number y devuelve un string'); })],
  ['Cada función explica qué hace con `/** … */`', () => enCarpeta((d) => cierto((tipos(empaqueta(d)).match(/\/\*\*[\s\S]*?\*\/\s*export/g) ?? []).length >= 2, 'El editor enseña ese comentario a quien usa tu paquete'))],
  ['Y sigue funcionando una vez instalado', () => enCarpeta((d) => igual(instala(d, empaqueta(d), "import { aMs } from 'PAQUETE'; console.log(aMs('1s'));").sale, '1000'))],
];
