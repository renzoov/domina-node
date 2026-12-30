// El chat con WebSockets a mano: /ws?nombre=Ana&sala=casa
import { WebSocketServer, WebSocket } from 'ws';

export function ponerChat(servidor) {
  const wss = new WebSocketServer({ noServer: true });

  // Solo /ws es nuestro. Lo demás se lo queda quien lo quiera (Socket.IO, en el paso 4)
  servidor.on('upgrade', (req, socket, cabeza) => {
    if (new URL(req.url, 'http://x').pathname !== '/ws') return;
    wss.handleUpgrade(req, socket, cabeza, (ws) => wss.emit('connection', ws, req));
  });

  wss.on('connection', (ws) => {
    ws.on('error', () => {});                // cerrar mal no puede tumbar el servidor
  });
}
