// El chat con WebSockets a mano: /ws?nombre=Ana&sala=casa
import type { Server } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';

const SEGUIDOS = 10;          // mensajes cada 5 segundos

/** Todo lo que el servidor puede enviar. Cada forma se distingue por su `tipo`. */
export type DelServidor =
  | { tipo: 'mensaje'; de: string; texto: string }
  | { tipo: 'gente'; nombres: string[] }
  | { tipo: 'error'; mensaje: string };

/** Una conexión que sabe de quién es. ws crea las suyas con esta clase. */
class Conexion extends WebSocket {
  nombre = '';
  sala = '';
  vive = true;
}

/** Lo que llega de la red es unknown. Esto lo mira y, si vale, le pone tipo. */
const esMensaje = (m: unknown): m is { tipo: 'mensaje'; texto: string } => (
  typeof m === 'object' && m !== null && 'tipo' in m && m.tipo === 'mensaje'
  && 'texto' in m && typeof m.texto === 'string');

export function ponerChat(servidor: Server, { cada = 30_000 } = {}): void {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096, WebSocket: Conexion });

  // Solo /ws es nuestro. Lo demás se lo queda quien lo quiera (Socket.IO, en el paso 4)
  servidor.on('upgrade', (req, socket, cabeza) => {
    const url = new URL(req.url ?? '/', 'http://x');
    if (url.pathname !== '/ws') return;
    const nombre = url.searchParams.get('nombre')?.trim() ?? '';
    const sala = url.searchParams.get('sala') ?? '';
    if (!nombre || nombre.length > 30 || !/^[\w-]{1,30}$/.test(sala)) {
      const cabeceras = 'Connection: close\r\nContent-Length: 0';
      return socket.end(`HTTP/1.1 400 Bad Request\r\n${cabeceras}\r\n\r\n`);
    }
    wss.handleUpgrade(req, socket, cabeza, (ws) => {
      wss.emit('connection', Object.assign(ws, { nombre, sala }), req);
    });
  });

  const deSala = (sala: string) => [...wss.clients].filter((c) => c.sala === sala && c.readyState === WebSocket.OPEN);
  const reparte = (sala: string, datos: DelServidor) => {
    const texto = JSON.stringify(datos);
    for (const c of deSala(sala)) {
      if (c.bufferedAmount > 1_000_000) {   // no lee: no guardes por esa persona
        c.terminate();
        continue;
      }
      c.send(texto);
    }
  };
  // Quién está, sin repetir: una persona puede tener dos pestañas
  const gente = (sala: string) => {
    const nombres = [...new Set(deSala(sala).map((c) => c.nombre))].sort();
    reparte(sala, { tipo: 'gente', nombres });
  };

  // Cada cierto tiempo, ¿sigues ahí? Quien no contestó a la pregunta anterior, fuera
  const reloj = setInterval(() => {
    for (const c of wss.clients) {
      if (!c.vive) { c.terminate(); continue; }
      c.vive = false;
      c.ping();
    }
  }, cada);
  servidor.on('close', () => clearInterval(reloj));

  wss.on('connection', (ws) => {
    ws.on('pong', () => { ws.vive = true; });
    let desde = 0, cuantos = 0;
    ws.on('error', () => {});                // cerrar mal no puede tumbar el servidor
    gente(ws.sala);
    ws.on('close', () => gente(ws.sala));
    ws.on('message', (crudo, binario) => {
      if (Date.now() - desde > 5000) { desde = Date.now(); cuantos = 0; }
      if (++cuantos > SEGUIDOS) return ws.close(1008, 'Vas muy rápido');
      let m: unknown;
      try { m = binario ? null : JSON.parse(crudo.toString()); } catch { /* no es JSON */ }
      const texto = esMensaje(m) ? m.texto.trim() : '';
      if (!texto || texto.length > 1000) {
        const error: DelServidor = { tipo: 'error', mensaje: 'No entiendo ese mensaje' };
        return ws.send(JSON.stringify(error));
      }
      reparte(ws.sala, { tipo: 'mensaje', de: ws.nombre, texto });
    });
  });
}
