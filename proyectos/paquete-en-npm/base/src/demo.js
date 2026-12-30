// Prueba rápida de tu paquete. No se publica.
import * as duracion from './index.js';

for (const texto of ['1h 30m', '45s', '2d']) {
  try {
    console.log(texto, '→', duracion.aMs(texto), 'ms');
  } catch (error) {
    console.log(texto, '→', error.message);
  }
}
