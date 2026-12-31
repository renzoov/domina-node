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

    async pedidosDe(quien, { cuantos = 10, despues = null } = {}) {
      const filtro = { cliente: quien };
      if (despues) {
        const p = await pedidos.findOne({ _id: despues, cliente: quien });
        if (!p) return [];
        // MongoDB no compara parejas: antes en el tiempo, o a la vez y con un id menor
        filtro.$or = [{ cuando: { $lt: p.cuando } }, { cuando: p.cuando, _id: { $lt: p._id } }];
      }
      return (await pedidos.find(filtro).sort({ cuando: -1, _id: -1 }).limit(cuantos).toArray()).map(aPedido);
    },
    async cancelar(id) {
      await transaccion(async (session) => {
        const p = await pedidos.findOneAndUpdate(
          { _id: id, estado: 'hecho' }, { $set: { estado: 'cancelado' } }, { session },
        );
        if (!p) return;                                      // ya estaba cancelado, o no existe
        for (const l of p.lineas) {
          await productos.updateOne({ _id: l.producto }, { $inc: { hay: l.cantidad } }, { session });
        }
      });
      const p = await this.pedido(id);
      if (!p) throw new NoExiste('Ese pedido no existe');
      return p;
    },

    ventas: ({ desde, hasta }) => pedidos.aggregate([
      { $match: { estado: 'hecho', cuando: { $gte: new Date(desde), $lt: new Date(hasta) } } },
      { $unwind: '$lineas' },
      { $group: {
        _id: '$lineas.producto', unidades: { $sum: '$lineas.cantidad' },
        total: { $sum: { $multiply: ['$lineas.cantidad', '$lineas.precio'] } },
      } },
      { $sort: { total: -1, _id: 1 } },
      { $project: { _id: 0, producto: '$_id', unidades: 1, total: 1 } },
    ]).toArray(),

    /** Todos los pedidos. El cursor los trae por tandas: nunca están todos en memoria. */
    async *todos() {
      for await (const p of pedidos.find().sort({ _id: 1 })) yield aPedido(p);
    },
    /** Guarda un pedido tal cual viene. Si ya está, lo pone al día. */
    guarda(p) {
      const { _id, estado, ...resto } = aDocumento(p);
      return pedidos.updateOne({ _id }, { $set: { estado }, $setOnInsert: resto }, { upsert: true });
    },
  };
}
