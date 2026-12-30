import { randomInt } from 'node:crypto';

// Sin 0, O, 1, l ni I: se confunden al leerlos en voz alta
const LETRAS = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const codigoNuevo = () => Array.from({ length: 6 }, () => LETRAS[randomInt(LETRAS.length)]).join('');
