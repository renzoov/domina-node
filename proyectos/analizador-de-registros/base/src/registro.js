// Entiende el registro. Una línea se ve así:
// 2026-07-01T00:00:00.000Z 10.0.3.141 GET /productos 200 34ms

/** Una línea → { hora, ip, metodo, ruta, estado, ms }, o null si no se entiende */
export function leerLinea(texto) {
  return null;
}
