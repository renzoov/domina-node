// Guarda contraseñas con scrypt. Es lo de la lección 17.3.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const deriva = promisify(scrypt);

export async function guardar(clave) {
  const sal = randomBytes(16);
  return `${sal.toString('hex')}:${(await deriva(clave, sal, 32)).toString('hex')}`;
}

export async function comprobar(clave, huella) {
  const [sal, espera] = huella.split(':').map((x) => Buffer.from(x, 'hex'));
  return timingSafeEqual(await deriva(clave, sal, 32), espera);
}
