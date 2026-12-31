// El almacén de datos, con MongoDB: un pedido es un documento, con sus líneas dentro.
import { randomUUID } from 'node:crypto';
import { MongoClient } from 'mongodb';
import { NoExiste, SinExistencias } from './errores.js';

const fuera = ({ _id, ...resto }) => ({ id: _id, ...resto });
const aPedido = ({ _id, cliente, cuando, total, estado, lineas }) => ({ id: _id, cliente, cuando: cuando.toISOString(), total, estado, lineas });
const aDocumento = ({ id, cuando, ...resto }) => ({ _id: id, ...resto, cuando: new Date(cuando) });

export function abrirMongo(url, { ahora = () => new Date() } = {}) {
  const cliente = new MongoClient(url), db = cliente.db();
  const productos = db.collection('productos'), pedidos = db.collection('pedidos');
  // Si dos transacciones tocan lo mismo, MongoDB corta una, y withTransaction la repite entera
  const transaccion = (hacer) => cliente.withSession((session) => (
    session.withTransaction(() => hacer(session))));

  return {
    prepara: () => pedidos.createIndex({ cliente: 1, cuando: -1, _id: -1 }),
    cierra: () => cliente.close(),
    productos: async () => (await productos.find().sort({ _id: 1 }).toArray()).map(fuera),
    ponProducto: ({ id, nombre, precio, hay }) => productos.replaceOne({ _id: id }, { nombre, precio, hay }, { upsert: true }),

    pedir: ({ cliente: quien, lineas }) => transaccion(async (session) => {
      const suyas = [];
      for (const l of lineas) {
        // Mirar y restar en la misma orden, como el UPDATE … WHERE hay >= n
        const p = await productos.findOneAndUpdate(
          { _id: l.producto, hay: { $gte: l.cantidad } },
          { $inc: { hay: -l.cantidad } }, { session },
        );
        if (!p) {
          if (await productos.findOne({ _id: l.producto }, { session })) throw new SinExistencias(l.producto);
          throw new NoExiste(`No existe el producto ${l.producto}`);
        }
        suyas.push({ producto: l.producto, nombre: p.nombre, precio: p.precio, cantidad: l.cantidad });
      }
      const pedido = { id: randomUUID(), cliente: quien, cuando: ahora().toISOString(), total: suyas.reduce((n, l) => n + l.precio * l.cantidad, 0), estado: 'hecho', lineas: suyas };
      await pedidos.insertOne(aDocumento(pedido), { session });
      return pedido;
    }),
    async pedido(id) {
      const p = await pedidos.findOne({ _id: id });
      return p ? aPedido(p) : null;
    },
  };
}
