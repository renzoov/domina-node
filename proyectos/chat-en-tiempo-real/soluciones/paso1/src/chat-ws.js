// El chat con WebSockets a mano: /ws?nombre=Ana&sala=casa
import { WebSocketServer, WebSocket } from 'ws';

export function ponerChat(servidor) {
  const wss = new WebSocketServer({ noServer: true });

  // Solo /ws es nuestro. Lo demás se lo queda quien lo quiera (Socket.IO, en el paso 4)
  servidor.on('upgrade', (req, socket, cabeza) => {
    if (new URL(req.url, 'http://x').pathname !== '/ws') return;
    wss.handleUpgrade(req, socket, cabeza, (ws) => wss.emit('connection', ws, req));
  });

  const reparte = (datos) => {
    const texto = JSON.stringify(datos);
    for (const c of wss.clients) if (c.readyState === WebSocket.OPEN) c.send(texto);
  };

  wss.on('connection', (ws) => {
    ws.on('error', () => {});                // cerrar mal no puede tumbar el servidor
    ws.on('message', (crudo, binario) => {
      let m;
      try { m = binario ? null : JSON.parse(crudo); } catch { /* no es JSON */ }
      const texto = typeof m?.texto === 'string' ? m.texto.trim() : '';
      if (m?.tipo !== 'mensaje' || !texto || texto.length > 1000) {
        return ws.send(JSON.stringify({ tipo: 'error', mensaje: 'No entiendo ese mensaje' }));
      }
      reparte({ tipo: 'mensaje', texto });
    });
  });
}
