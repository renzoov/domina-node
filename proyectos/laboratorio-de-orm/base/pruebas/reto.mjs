import { cierto, igual, trae } from './ayuda.mjs';
import { datos } from './contrato.mjs';
const LINEAS = [{ producto: 'Bolígrafo', cantidad: 3 }, { producto: 'Libreta', cantidad: 2 }, { producto: 'Taza', cantidad: 1 }];
const reto = (n) => [`Con ${n}: \`pedido(id)\``, () => datos(async ({ url }) => {
  const abrir = await trae(`src/con-${n}.js`, 'abrir'), q = [], x = await abrir(url, (t) => q.push(String(t)));
  try {
    cierto(typeof x.pedido === 'function', `En src/con-${n}.js falta pedido()`);
    igual(await x.pedido(24), { id: 24, cliente: 'Luis', creado: '2026-03-02T09:00:00.123Z', total: 1400, lineas: LINEAS });
    igual(await x.pedido(25), { id: 25, cliente: 'Ana', creado: '2026-03-02T10:00:00.123Z', total: 0, lineas: [] }, 'El 25, que no tiene líneas');
    for (const id of [99, undefined, null, 'hola', 1.5]) igual(await x.pedido(id), null, `pedido(${id})`);
    q.length = 0; await x.pedido(1); cierto(q.length >= 1 && q.length <= 2, `Salen ${q.length} consultas`);
    igual((await x.pedidos({ cuantos: 2 })).map((p) => p.id), [25, 24], 'pedidos() sigue igual. Los id');
  } finally { await x.cerrar(); }
})];
export default ['sql', 'kysely', 'drizzle', 'prisma', 'typeorm'].map(reto);
