import { cierto, igual, trae } from './ayuda.mjs';
import { contiene, noContiene } from './web.mjs';
import { panel, plano } from './panel.mjs';
export default [
  ['El informe compara con el mes anterior', () => panel(async (v) => { contiene(plano(await v.pide('/informe?mes=2026-03')), '708,15 € más'); contiene(plano(await v.pide('/informe?mes=2026-04')), '720,50 € menos'); })],
  ['Y enseña seis meses, también los vacíos', () => panel(async (v) => { const r = plano(await v.pide('/informe?mes=2026-03')); contiene(r, 'octubre de 2025', 'noviembre de 2025', 'diciembre de 2025', '40,00 €', 'height: 100%', 'height: 0%'); noContiene(r, 'NaN', 'septiembre de 2025'); })],
  ['`/gastos.csv` se descarga con su nombre', () => panel(async (v) => { const r = await v.pide('/gastos.csv?mes=2026-03'); igual(r.estado, 200); cierto(/^text\/csv/.test(r.cabeceras.get('content-type')), 'Falta Content-Type: text/csv'); contiene(r.cabeceras.get('content-disposition') ?? '', 'attachment', 'gastos-2026-03.csv'); })],
  ['Excel lo abre bien: marca inicial, `;` y coma decimal', () => panel(async (v) => { const b = Buffer.from(await (await fetch(`${v.raiz}/gastos.csv?mes=2026-03`)).arrayBuffer()); igual(b.subarray(0, 3).toString('hex'), 'efbbbf', 'Los tres primeros bytes'); igual(b.subarray(3).toString().trim().split('\r\n'), ['fecha;tipo;concepto;importe', '2026-03-01;casa;Alquiler;620,00', '2026-03-09;comida;Mercado;84,50', '2026-03-21;ocio;Cine;16,00']); })],
  ['Comillas, `;` y saltos no rompen las columnas', async () => { const c = await trae('src/informes.js', 'celda'); igual(['pan', 'a;b', 'di "hola"', 'dos\nlíneas'].map((x) => c(x)), ['pan', '"a;b"', '"di ""hola"""', '"dos\nlíneas"']); }],
  ['Una fórmula escrita como concepto no se ejecuta en Excel', async () => { const c = await trae('src/informes.js', 'celda'); for (const x of ['=1+1', '+34 600', '-2', '@SUM(A1)', '=HYPERLINK("http://x";"clic")']) cierto(/^"?'/.test(c(x)), `celda(${JSON.stringify(x)}) da ${c(x)}: ponle un apóstrofo delante`); }],
];
