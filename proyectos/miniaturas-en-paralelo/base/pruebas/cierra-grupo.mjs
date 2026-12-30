// Un programa entero que usa el grupo y lo cierra: si algo queda vivo, no termina.
import { Grupo } from '../src/grupo.js';
const g = new Grupo(new URL('../src/obrero-de-prueba.js', import.meta.url), 2);
console.log((await g.pedir({ valor: 'fin' })).valor);
await g.cerrar();
