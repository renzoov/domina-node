// El mismo chat con Socket.IO: salas, confirmaciones y «está escribiendo».
import { Server } from 'socket.io';

const vale = (t, max) => typeof t === 'string' && t.trim().length > 0 && t.length <= max;

export function ponerSalas(servidor, { historial }) {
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

  const gente = async (sala) => {
    const dentro = await io.in(sala).fetchSockets();
    return [...new Set(dentro.map((s) => s.data.nombre))].sort();
  };
  const avisaGente = async (sala) => io.to(sala).emit('gente', await gente(sala));

  io.on('connection', (socket) => {
    const { nombre } = socket.data;
    const enSala = () => socket.data.sala;

    socket.on('entra', async ({ sala, desde } = {}, listo) => {
      if (typeof listo !== 'function') return;
      if (typeof sala !== 'string' || !/^[\w-]{1,30}$/.test(sala)) return listo({ error: 'Esa sala no vale' });
      const antes = enSala();
      if (antes && antes !== sala) { await socket.leave(antes); avisaGente(antes); }
      socket.data.sala = sala;
      await socket.join(sala);
      const vuelve = Number.isInteger(desde);
      const mensajes = vuelve ? historial.despuesDe(sala, desde) : historial.ultimos(sala);
      listo({ gente: await gente(sala), mensajes });
      avisaGente(sala);
    });

    socket.on('mensaje', ({ texto, clave } = {}, listo) => {
      if (typeof listo !== 'function') return;
      if (!enSala()) return listo({ error: 'Entra primero en una sala' });
      if (!vale(texto, 1000)) return listo({ error: 'Escribe entre 1 y 1000 letras' });
      if (!vale(clave, 64)) return listo({ error: 'Falta la clave' });
      const datos = { sala: enSala(), de: nombre, texto: texto.trim(), clave };
      const { mensaje, nuevo } = historial.guarda(datos);
      if (nuevo) io.to(enSala()).emit('mensaje', mensaje);
      listo({ ok: true, id: mensaje.id });
    });

    socket.on('anteriores', (antes, listo) => {
      if (typeof listo !== 'function') return;
      if (!enSala() || !Number.isInteger(antes)) return listo({ error: 'No vale' });
      listo({ mensajes: historial.ultimos(enSala(), antes) });
    });

    // A los demás, no a mí. Si alguno se pierde, no pasa nada
    socket.on('escribe', () => {
      if (enSala()) socket.to(enSala()).volatile.emit('escribe', nombre);
    });

    socket.on('disconnect', () => { if (enSala()) avisaGente(enSala()); });
  });
  return io;
}
