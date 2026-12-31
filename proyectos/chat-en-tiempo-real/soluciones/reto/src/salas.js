// El mismo chat con Socket.IO: salas, confirmaciones y «está escribiendo».
import { Server } from 'socket.io';

const vale = (t, max) => typeof t === 'string' && t.trim().length > 0 && t.length <= max;

export async function ponerSalas(servidor, { historial, redis }) {
  const io = new Server(servidor, {
    serveClient: true, maxHttpBufferSize: 10_000,
    destroyUpgrade: false,                    // las otras conexiones, para ws
  });

  io.use((socket, sigue) => {
    const { nombre } = socket.handshake.auth;
    if (!vale(nombre, 30)) return sigue(new Error('Di cómo te llamas'));
    socket.data.nombre = nombre.trim();
    sigue();
  });

  // Todo lo que se reparte pasa por Redis: cada copia lo entrega a los suyos
  const escucha = redis.duplicate();
  escucha.on('error', (e) => console.error('redis:', e.message));
  await escucha.connect();
  await escucha.subscribe('chat', async (crudo) => {
    const { sala, evento, datos, menos } = JSON.parse(crudo);
    // La lista se lee aquí: así nunca llega una vieja
    if (evento === 'gente') return io.local.to(sala).emit('gente', await gente(sala));
    io.local.to(sala).except(menos ?? []).emit(evento, datos);
  });
  const reparte = (sala, evento, datos, menos) => {
    return redis.publish('chat', JSON.stringify({ sala, evento, datos, menos }));
  };

  // Quién está en cada sala, en un hash que ven todas las copias
  const gente = async (sala) => {
    const todos = await redis.hGetAll(`gente:${sala}`);
    return [...new Set(Object.values(todos))].sort();
  };
  const avisaGente = (sala) => reparte(sala, 'gente');
  const sale = async (socket, sala) => {
    await redis.hDel(`gente:${sala}`, socket.id);
    await avisaGente(sala);
  };
  servidor.on('close', () => escucha.destroy());

  io.on('connection', (socket) => {
    const { nombre } = socket.data;
    const enSala = () => socket.data.sala;

    socket.on('entra', async ({ sala, desde } = {}, listo) => {
      if (typeof listo !== 'function') return;
      if (typeof sala !== 'string' || !/^[\w-]{1,30}$/.test(sala)) return listo({ error: 'Esa sala no vale' });
      const antes = enSala();
      if (antes && antes !== sala) { await socket.leave(antes); await sale(socket, antes); }
      socket.data.sala = sala;
      await socket.join(sala);
      await redis.hSet(`gente:${sala}`, socket.id, nombre);
      const vuelve = Number.isInteger(desde);
      const mensajes = vuelve ? historial.despuesDe(sala, desde) : historial.ultimos(sala);
      listo({ gente: await gente(sala), mensajes, leidos: historial.leidos(sala) });
      avisaGente(sala);
    });

    socket.on('mensaje', ({ texto, clave } = {}, listo) => {
      if (typeof listo !== 'function') return;
      if (!enSala()) return listo({ error: 'Entra primero en una sala' });
      if (!vale(texto, 1000)) return listo({ error: 'Escribe entre 1 y 1000 letras' });
      if (!vale(clave, 64)) return listo({ error: 'Falta la clave' });
      const datos = { sala: enSala(), de: nombre, texto: texto.trim(), clave };
      const { mensaje, nuevo } = historial.guarda(datos);
      if (nuevo) reparte(enSala(), 'mensaje', mensaje);
      listo({ ok: true, id: mensaje.id });
    });

    socket.on('anteriores', (antes, listo) => {
      if (typeof listo !== 'function') return;
      if (!enSala() || !Number.isInteger(antes)) return listo({ error: 'No vale' });
      listo({ mensajes: historial.ultimos(enSala(), antes) });
    });

    socket.on('leido', (id) => {
      const sala = enSala();
      if (!sala || !historial.lee(sala, nombre, id)) return;
      reparte(sala, 'leido', { nombre, hasta: id }, [socket.id]);
    });

    // A los demás, no a mí. Si alguno se pierde, no pasa nada
    socket.on('escribe', () => { if (enSala()) reparte(enSala(), 'escribe', nombre, [socket.id]); });

    socket.on('disconnect', () => { if (enSala() && redis.isOpen) sale(socket, enSala()).catch(() => {}); });
  });
  return io;
}
