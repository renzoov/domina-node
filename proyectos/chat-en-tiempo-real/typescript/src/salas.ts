// El mismo chat con Socket.IO: salas, confirmaciones y «está escribiendo».
import type { Server as ServidorHttp } from 'node:http';
import { Server, type Socket } from 'socket.io';
import type { Historial, Mensaje } from './historial.ts';
import type { Redis } from './redis.ts';

/** Con esto contesta el servidor: lo que pediste, o un error. */
type Listo<Bien> = (respuesta: Bien | { error: string }) => void;
/** Lo que puede enviar el navegador. Sus datos vienen de fuera: son unknown hasta que se miran. */
export interface DelCliente {
  entra(datos: { sala?: unknown; desde?: unknown } | undefined, listo: Listo<{ gente: string[]; mensajes: Mensaje[] }>): void;
  mensaje(datos: { texto?: unknown; clave?: unknown } | undefined, listo: Listo<{ ok: true; id: number }>): void;
  anteriores(antes: unknown, listo: Listo<{ mensajes: Mensaje[] }>): void;
  escribe(): void;
}
/** Lo que puede recibir. */
export interface DelServidor {
  gente(nombres: string[]): void;
  mensaje(mensaje: Mensaje): void;
  escribe(nombre: string): void;
}
/** Lo que se guarda de cada conexión. */
interface Datos { nombre: string; sala?: string }

/** Lo que viaja por Redis de una copia a las demás. */
type Reparto =
  | { sala: string; evento: 'gente' }
  | { sala: string; evento: 'mensaje'; datos: Mensaje }
  | { sala: string; evento: 'escribe'; datos: string; menos: string };

type Enchufe = Socket<DelCliente, DelServidor, {}, Datos>;
interface Opciones { historial: Historial; redis: Redis }

const vale = (t: unknown, max: number): t is string => typeof t === 'string' && t.trim().length > 0 && t.length <= max;
const entero = (n: unknown): n is number => Number.isInteger(n);

export async function ponerSalas(servidor: ServidorHttp, { historial, redis }: Opciones) {
  const io = new Server<DelCliente, DelServidor, {}, Datos>(servidor, {
    serveClient: true, maxHttpBufferSize: 10_000,
    destroyUpgrade: false,                    // las otras conexiones, para ws
  });

  io.use((socket, sigue) => {
    const nombre: unknown = socket.handshake.auth.nombre;
    if (!vale(nombre, 30)) return sigue(new Error('Di cómo te llamas'));
    socket.data.nombre = nombre.trim();
    sigue();
  });

  // Todo lo que se reparte pasa por Redis: cada copia lo entrega a los suyos
  const escucha = redis.duplicate();
  escucha.on('error', (e: Error) => console.error('redis:', e.message));
  await escucha.connect();
  await escucha.subscribe('chat', async (crudo) => {
    const r: Reparto = JSON.parse(crudo);     // lo escribió otra copia de este mismo programa
    const enSala = io.local.to(r.sala);
    switch (r.evento) {
      // La lista se lee aquí: así nunca llega una vieja
      case 'gente': enSala.emit('gente', await gente(r.sala)); break;
      case 'mensaje': enSala.emit('mensaje', r.datos); break;
      case 'escribe': enSala.except(r.menos).emit('escribe', r.datos); break;
    }
  });
  const reparte = (r: Reparto) => redis.publish('chat', JSON.stringify(r));

  // Quién está en cada sala, en un hash que ven todas las copias
  const gente = async (sala: string) => {
    const todos = await redis.hGetAll(`gente:${sala}`);
    return [...new Set(Object.values(todos))].sort();
  };
  const sale = async (socket: Enchufe, sala: string) => {
    await redis.hDel(`gente:${sala}`, socket.id);
    await reparte({ sala, evento: 'gente' });
  };
  servidor.on('close', () => escucha.destroy());

  io.on('connection', (socket) => {
    const { nombre } = socket.data;

    socket.on('entra', async ({ sala, desde } = {}, listo) => {
      if (typeof listo !== 'function') return;
      if (typeof sala !== 'string' || !/^[\w-]{1,30}$/.test(sala)) return listo({ error: 'Esa sala no vale' });
      const antes = socket.data.sala;
      if (antes && antes !== sala) { await socket.leave(antes); await sale(socket, antes); }
      socket.data.sala = sala;
      await socket.join(sala);
      await redis.hSet(`gente:${sala}`, socket.id, nombre);
      const mensajes = entero(desde) ? historial.despuesDe(sala, desde) : historial.ultimos(sala);
      listo({ gente: await gente(sala), mensajes });
      reparte({ sala, evento: 'gente' });
    });

    socket.on('mensaje', ({ texto, clave } = {}, listo) => {
      if (typeof listo !== 'function') return;
      const { sala } = socket.data;
      if (!sala) return listo({ error: 'Entra primero en una sala' });
      if (!vale(texto, 1000)) return listo({ error: 'Escribe entre 1 y 1000 letras' });
      if (!vale(clave, 64)) return listo({ error: 'Falta la clave' });
      const { mensaje, nuevo } = historial.guarda({ sala, de: nombre, texto: texto.trim(), clave });
      if (nuevo) reparte({ sala, evento: 'mensaje', datos: mensaje });
      listo({ ok: true, id: mensaje.id });
    });

    socket.on('anteriores', (antes, listo) => {
      if (typeof listo !== 'function') return;
      const { sala } = socket.data;
      if (!sala || !entero(antes)) return listo({ error: 'No vale' });
      listo({ mensajes: historial.ultimos(sala, antes) });
    });

    // A los demás, no a mí. Si alguno se pierde, no pasa nada
    socket.on('escribe', () => {
      const { sala } = socket.data;
      if (sala) reparte({ sala, evento: 'escribe', datos: nombre, menos: socket.id });
    });

    socket.on('disconnect', () => {
      const { sala } = socket.data;
      if (sala && redis.isOpen) sale(socket, sala).catch(() => {});
    });
  });
  return io;
}
