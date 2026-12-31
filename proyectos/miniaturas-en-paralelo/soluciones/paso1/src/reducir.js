// Hace pequeña una imagen. Una imagen es { ancho, alto, pixeles }: mira src/png.js.

/** La misma imagen, con ese ancho y sus proporciones. Cada punto nuevo es la media de los que sustituye. */
export function reducir(imagen, ancho) {
  if (ancho >= imagen.ancho) return imagen;
  const alto = Math.max(1, Math.round((imagen.alto * ancho) / imagen.ancho));
  const pixeles = new Uint8Array(ancho * alto * 4);
  for (let y = 0, i = 0; y < alto; y++) {
    const y1 = Math.floor((y * imagen.alto) / alto);
    const y2 = Math.max(y1 + 1, Math.floor(((y + 1) * imagen.alto) / alto));
    for (let x = 0; x < ancho; x++, i += 4) {
      const x1 = Math.floor((x * imagen.ancho) / ancho);
      const x2 = Math.max(x1 + 1, Math.floor(((x + 1) * imagen.ancho) / ancho));
      let r = 0, v = 0, a = 0, o = 0;
      for (let fila = y1; fila < y2; fila++) {
        for (let col = x1, j = (fila * imagen.ancho + x1) * 4; col < x2; col++, j += 4) {
          r += imagen.pixeles[j]; v += imagen.pixeles[j + 1];
          a += imagen.pixeles[j + 2]; o += imagen.pixeles[j + 3];
        }
      }
      const cuantos = (y2 - y1) * (x2 - x1);
      pixeles[i] = Math.round(r / cuantos); pixeles[i + 1] = Math.round(v / cuantos);
      pixeles[i + 2] = Math.round(a / cuantos); pixeles[i + 3] = Math.round(o / cuantos);
    }
  }
  return { ancho, alto, pixeles };
}
