import { euros, eurosRedondos } from './formato.ts';

export interface Dato { nombre: string; valor: number }
interface Grafico { titulo: string; datos: Dato[]; ancho?: number }

const SIGNOS: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapa = (t: string) => t.replace(/[&<>"]/g, (s) => SIGNOS[s] ?? s);
const corta = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
const AZUL = '#2a78d6', GRIS = '#9aa5b1';
const lienzo = (titulo: string, ancho: number, alto: number, dentro: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" width="${ancho}" height="${alto}" role="img" aria-label="${escapa(titulo)}" font-family="Roboto, sans-serif" font-size="12" fill="#1a1a1a">
<text x="0" y="16" font-size="14" font-weight="bold">${escapa(titulo)}</text>
${dentro}
</svg>`;

/** Barras tumbadas, desde cero. `datos` es [{ nombre, valor }]. Destaca la primera. */
export function barras({ titulo, datos, ancho = 515 }: Grafico): string {
  const izquierda = 130, derecha = 90, fila = 28, arriba = 32;
  const maximo = Math.max(1, ...datos.map((d) => d.valor));
  return lienzo(titulo, ancho, arriba + datos.length * fila, datos.map((d, i) => {
    const y = arriba + i * fila;
    const largo = Math.round((d.valor / maximo) * (ancho - izquierda - derecha) * 10) / 10;
    return `<text x="${izquierda - 8}" y="${y + 14}" text-anchor="end">${escapa(corta(d.nombre, 20))}</text>
<rect data-valor="${d.valor}" x="${izquierda}" y="${y}" width="${largo}" height="20" fill="${i ? GRIS : AZUL}"/>
<text x="${izquierda + largo + 6}" y="${y + 14}">${euros(d.valor)}</text>`;
  }).join('\n'));
}

/** Una línea en el tiempo, con el eje desde cero. Escribe solo el último valor y el más alto. */
export function linea({ titulo, datos, ancho = 515, alto = 170 }: Grafico & { alto?: number }): string {
  const arriba = 48, abajo = alto - 22, izquierda = 26, derecha = ancho - 46;
  const maximo = Math.max(1, ...datos.map((d) => d.valor));
  const uno = (n: number) => Math.round(n * 10) / 10;
  const puntos = datos.map((d, i) => {
    const parte = datos.length > 1 ? i / (datos.length - 1) : 0.5;
    return {
      ...d, x: uno(izquierda + parte * (derecha - izquierda)),
      y: uno(abajo - (d.valor / maximo) * (abajo - arriba)),
    };
  });
  const alta = puntos.findIndex((p) => p.valor === maximo), dice = new Set([alta, puntos.length - 1]);
  return lienzo(titulo, ancho, alto, `<path d="M${izquierda} ${abajo}H${derecha}" stroke="#c9ced6" fill="none"/>
<polyline points="${puntos.map((p) => `${p.x},${p.y}`).join(' ')}" fill="none" stroke="${AZUL}" stroke-width="2"/>
${puntos.map((p, i) => `<circle data-valor="${p.valor}" cx="${p.x}" cy="${p.y}" r="3" fill="${AZUL}"/>
<text x="${p.x}" y="${alto - 6}" text-anchor="middle" font-size="10">${escapa(p.nombre)}</text>${dice.has(i) ? `<text x="${p.x}" y="${p.y + ((puntos[i - 1]?.valor ?? 0) > p.valor ? 18 : -8)}" text-anchor="middle">${eurosRedondos(p.valor)}</text>` : ''}`).join('\n')}`);
}
