// Con Prisma 8. El contrato ya está hecho y generado, en src/prisma.
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contrato from './prisma/contract.json' with { type: 'json' };
import { aPedido } from './forma.js';

export function abrir(url, mirar = () => {}) {
  const espia = { name: 'espia', familyId: 'sql', beforeEncode(plan) { mirar(plan.sql); } };
  const db = postgres({
    contract: contractFromJson(contrato), url, middleware: [espia],
    verifyContractSignature: false,          // estas tablas no las creó Prisma
  });
  return {
    async pedidos({ clienteId, cuantos = 20 } = {}) {
      const filas = await db.orm.public.Pedido.select('id', 'creado')
        .include('cliente', (c) => c.select('nombre'))
        .include('lineas', (l) => l.select('cantidad', 'precio')
          .include('producto', (x) => x.select('nombre')))
        .with((q) => clienteId !== undefined && q.where({ clienteId }))
        .orderBy((p) => p.id.desc()).limit(cuantos).all();
      return filas.map(aPedido);
    },
    crear: ({ clienteId, lineas }) => db.transaction(async (tx) => {
      const { Linea, Pedido, Producto } = tx.orm.public;
      const { id } = await Pedido.select('id').create({ clienteId });
      const productos = await Producto.select('id', 'precio').where((x) => x.id.in(lineas.map((l) => l.productoId))).all();
      const precio = new Map(productos.map((x) => [x.id, x.precio]));
      if (precio.size !== lineas.length) throw new Error('Un producto no existe');
      await Linea.createAll(lineas.map((l) => ({ pedidoId: id, ...l, precio: precio.get(l.productoId) })));
      return id;
    }),
    cerrar: () => db.close(),
  };
}
