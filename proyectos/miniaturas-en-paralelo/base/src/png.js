// Lee y escribe PNG con lo que Node ya trae. No hace falta tocarlo.
// Una imagen es { ancho, alto, pixeles }: cuatro bytes por punto (rojo, verde, azul y opacidad), fila a fila.
import { crc32, deflateSync, inflateSync } from 'node:zlib';

const FIRMA = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function leerPng(bytes) {
  if (!bytes.subarray(0, 8).equals(FIRMA)) throw new Error('No es un PNG');
  let ancho, alto, canales;
  const partes = [];
  for (let i = 8; i < bytes.length;) {
    const largo = bytes.readUInt32BE(i), tipo = bytes.toString('latin1', i + 4, i + 8), datos = bytes.subarray(i + 8, i + 8 + largo);
    if (tipo === 'IHDR') {
      ancho = datos.readUInt32BE(0); alto = datos.readUInt32BE(4);
      canales = { 2: 3, 6: 4 }[datos[9]];
      if (datos[8] !== 8 || !canales || datos[12]) throw new Error('Este PNG usa un formato que no sé leer');
    } else if (tipo === 'IDAT') partes.push(datos);
    i += 12 + largo;
  }
  if (!ancho || !alto) throw new Error('PNG incompleto');
  const crudo = inflateSync(Buffer.concat(partes)), porFila = ancho * canales;
  if (crudo.length < (porFila + 1) * alto) throw new Error('PNG incompleto');
  const filas = Buffer.alloc(porFila * alto);
  for (let y = 0; y < alto; y++) {
    const filtro = crudo[y * (porFila + 1)], de = y * (porFila + 1) + 1, a = y * porFila;
    for (let x = 0; x < porFila; x++) {
      const izq = x >= canales ? filas[a + x - canales] : 0, arr = y ? filas[a + x - porFila] : 0, esq = y && x >= canales ? filas[a + x - porFila - canales] : 0;
      let suma = 0;
      if (filtro === 1) suma = izq;
      else if (filtro === 2) suma = arr;
      else if (filtro === 3) suma = (izq + arr) >> 1;
      else if (filtro === 4) { const p = izq + arr - esq, pi = Math.abs(p - izq), pa = Math.abs(p - arr), pe = Math.abs(p - esq); suma = pi <= pa && pi <= pe ? izq : pa <= pe ? arr : esq; }
      filas[a + x] = crudo[de + x] + suma;
    }
  }
  if (canales === 4) return { ancho, alto, pixeles: new Uint8Array(filas) };
  const pixeles = new Uint8Array(ancho * alto * 4).fill(255);
  for (let i = 0, j = 0; i < filas.length; i += 3, j += 4) { pixeles[j] = filas[i]; pixeles[j + 1] = filas[i + 1]; pixeles[j + 2] = filas[i + 2]; }
  return { ancho, alto, pixeles };
}

export function escribirPng({ ancho, alto, pixeles }) {
  const crudo = Buffer.alloc((ancho * 4 + 1) * alto);
  for (let y = 0; y < alto; y++) crudo.set(pixeles.subarray(y * ancho * 4, (y + 1) * ancho * 4), y * (ancho * 4 + 1) + 1);
  const trozo = (tipo, datos) => {
    const t = Buffer.concat([Buffer.from(tipo, 'latin1'), datos]), b = Buffer.alloc(t.length + 8);
    b.writeUInt32BE(datos.length, 0); t.copy(b, 4); b.writeUInt32BE(crc32(t), t.length + 4);
    return b;
  };
  const cabecera = Buffer.alloc(13);
  cabecera.writeUInt32BE(ancho, 0); cabecera.writeUInt32BE(alto, 4); cabecera[8] = 8; cabecera[9] = 6;
  return Buffer.concat([FIRMA, trozo('IHDR', cabecera), trozo('IDAT', deflateSync(crudo, { level: 3 })), trozo('IEND', Buffer.alloc(0))]);
}
