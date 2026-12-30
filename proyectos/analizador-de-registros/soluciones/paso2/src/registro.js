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

/** De trozos de bytes, cortados por donde sea, a líneas enteras */
export async function* lineas(trozos) {
  const texto = new TextDecoder();              // con stream: true guarda los bytes de una letra a medias
  let resto = '';
  for await (const trozo of trozos) {
    const partes = (resto + texto.decode(trozo, { stream: true })).split('\n');
    resto = partes.pop();                       // la última puede estar sin acabar
    for (const parte of partes) yield parte.endsWith('\r') ? parte.slice(0, -1) : parte;
  }
  resto += texto.decode();
  if (resto) yield resto;
}
