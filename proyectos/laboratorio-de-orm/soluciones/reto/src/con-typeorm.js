// Con TypeORM. EntitySchema es lo mismo que los decoradores, sin necesitar un compilador.
import { DataSource, EntitySchema, In } from 'typeorm';
import { aPedido, unPedido } from './forma.js';

const id = { type: 'integer', primary: true, generated: 'identity', generatedIdentity: 'BY DEFAULT' };
const Cliente = new EntitySchema({ name: 'Cliente', tableName: 'clientes', columns: { id, nombre: { type: 'text' } } });
const Producto = new EntitySchema({ name: 'Producto', tableName: 'productos', columns: { id, nombre: { type: 'text' }, precio: { type: 'integer' } } });
const Pedido = new EntitySchema({
  name: 'Pedido', tableName: 'pedidos',
  columns: { id, creado: { type: 'timestamptz', precision: 3, createDate: true } },
  relations: {
    cliente: { type: 'many-to-one', target: 'Cliente', joinColumn: { name: 'cliente_id' } },
    lineas: { type: 'one-to-many', target: 'Linea', inverseSide: 'pedido' },
  },
});
const Linea = new EntitySchema({
  name: 'Linea', tableName: 'lineas',
  columns: {
    pedidoId: { type: 'integer', primary: true, name: 'pedido_id' },
    productoId: { type: 'integer', primary: true, name: 'producto_id' },
    cantidad: { type: 'integer' }, precio: { type: 'integer' },
  },
  relations: {
    pedido: {
      type: 'many-to-one', target: 'Pedido', joinColumn: { name: 'pedido_id' }, inverseSide: 'lineas',
    },
    producto: { type: 'many-to-one', target: 'Producto', joinColumn: { name: 'producto_id' } },
  },
});

export async function abrir(url, mirar = () => {}) {
  const nada = () => {};
  const datos = await new DataSource({
    type: 'postgres', url, entities: [Cliente, Producto, Pedido, Linea], logging: ['query'],
    logger: { logQuery: (t) => /version\(\)|current_schema|TRANSACTION|COMMIT|ROLLBACK/.test(t) || mirar(t), logQueryError: nada, logQuerySlow: nada, logSchemaBuild: nada, logMigration: nada, log: nada },
  }).initialize();
  return {
    pedido(n) { return unPedido(this, n); },
    async pedidos({ clienteId, id: uno, cuantos = 20 } = {}) {
      const filas = await datos.getRepository(Pedido).find({
        select: {
          id: true, creado: true, cliente: { id: true, nombre: true },
          lineas: {
            pedidoId: true, productoId: true, cantidad: true, precio: true,
            producto: { id: true, nombre: true },
          },
        },
        relations: { cliente: true, lineas: { producto: true } },
        // Aquí, un undefined dentro del filtro lanza
        where: { ...(clienteId !== undefined && { cliente: { id: clienteId } }), ...(uno !== undefined && { id: uno }) },
        order: { id: 'DESC' }, take: cuantos,
      });
      return filas.map(aPedido);
    },
    crear: ({ clienteId, lineas }) => datos.transaction(async (m) => {
      const { identifiers: [{ id: pedidoId }] } = await m.insert(Pedido, { cliente: { id: clienteId } });
      const productos = await m.findBy(Producto, { id: In(lineas.map((l) => l.productoId)) });
      const precio = new Map(productos.map((x) => [x.id, x.precio]));
      if (precio.size !== lineas.length) throw new Error('Un producto no existe');
      await m.insert(Linea, lineas.map((l) => ({ pedidoId, ...l, precio: precio.get(l.productoId) })));
      return pedidoId;
    }),
    cerrar: () => datos.destroy(),
  };
}
