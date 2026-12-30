// Entiende el registro. Una línea se ve así:
// 2026-07-01T00:00:00.000Z 10.0.3.141 GET /productos 200 34ms

const FORMA = /^(\S+) (\S+) ([A-Z]+) ([^\s?]+)\S* (\d{3}) (\d+)ms$/;

/** Una línea → { hora, ip, metodo, ruta, estado, ms }, o null si no se entiende */
export function leerLinea(texto) {
  const m = FORMA.exec(texto);
  if (!m) return null;
  const [, hora, ip, metodo, ruta, estado, ms] = m;
  return { hora, ip, metodo, ruta, estado: Number(estado), ms: Number(ms) };
}
