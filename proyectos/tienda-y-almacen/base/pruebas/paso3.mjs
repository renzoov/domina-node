import { cierto, igual } from './ayuda.mjs';
import { S, tienda } from './dos.mjs';
const roto = (code, details = 'secreto: 10.0.0.4') => ({ enMedio: (c) => ({ ...c, ver: async () => { throw Object.assign(new Error(details), { code, details }); } }) });
export default [
  ['La página pregunta en JSON, y por dentro va por gRPC', () => tienda(async (v) => { const r = await v.pide('/productos/taza'); igual([r.estado, r.json], [200, { producto: 'taza', hay: 8 }]); })],
  ['`NOT_FOUND` es un 404', () => tienda(async (v) => { const r = await v.pide('/productos/nave'); igual([r.estado, r.json?.error?.codigo], [404, 'not_found']); cierto(typeof r.json.error.mensaje === 'string'); })],
  ['Con el almacén apagado: 503, pronto y sin detalles', () => tienda(async (v, { apaga }) => { await v.pide('/productos/taza'); apaga(); const t = performance.now(), r = await v.pide('/productos/taza'); cierto([503, 504].includes(r.estado), `Responde ${r.estado}`); cierto(performance.now() - t < 2500, 'Tarda demasiado'); cierto(!/127\.0\.0\.1|ECONN|50051/.test(r.texto), `La respuesta enseña detalles: ${r.texto}`); })],
  ['Cada código, con su estado', async () => { for (const [c, e] of [['INVALID_ARGUMENT', 400], ['FAILED_PRECONDITION', 409], ['UNAVAILABLE', 503], ['DEADLINE_EXCEEDED', 504], ['INTERNAL', 500], ['UNKNOWN', 500]]) await tienda(async (v) => { const r = await v.pide('/productos/taza'); igual(r.estado, e, c); if (e >= 500) cierto(!r.texto.includes('10.0.0.4'), `${c}: la respuesta enseña detalles de dentro`); }, roto(S[c])); }],
];
