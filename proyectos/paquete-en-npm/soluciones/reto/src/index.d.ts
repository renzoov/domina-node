/**
 * Convierte una duración escrita en milisegundos.
 * @example aMs('1h 30m') // 5400000
 * @throws {RangeError} si no se entiende
 */
export function aMs(texto: string): number;

/**
 * Escribe unos milisegundos para que los lea una persona.
 * @example aTexto(5_400_000) // '1h 30m'
 * @throws {RangeError} si es negativo o no es finito
 */
export function aTexto(ms: number, opciones?: { /** '1 hora 30 minutos' */ largo?: boolean; /** Para las palabras de `largo` */ idioma?: 'es' | 'en' }): string;
