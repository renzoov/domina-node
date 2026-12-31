// El chat con WebSockets a mano: /ws?nombre=Ana&sala=casa
import { WebSocketServer, WebSocket } from 'ws';

export function ponerChat(servidor) {
  const wss = new WebSocketServer({ noServer: true });

  // Solo /ws es nuestro. Lo demás se lo queda quien lo quiera (Socket.IO, en el paso 4)
  servidor.on('upgrade', (req, socket, cabeza) => {
    const url = new URL(req.url, 'http://x');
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

  const abierta = (c) => c.readyState === WebSocket.OPEN;
  const deSala = (sala) => [...wss.clients].filter((c) => c.sala === sala && abierta(c));
  const reparte = (sala, datos) => {
    const texto = JSON.stringify(datos);
    for (const c of deSala(sala)) {
      c.send(texto);
    }
  };
  // Quién está, sin repetir: una persona puede tener dos pestañas
  const gente = (sala) => {
    const nombres = [...new Set(deSala(sala).map((c) => c.nombre))].sort();
    reparte(sala, { tipo: 'gente', nombres });
  };

  wss.on('connection', (ws) => {
    ws.on('error', () => {});                // cerrar mal no puede tumbar el servidor
    gente(ws.sala);
    ws.on('close', () => gente(ws.sala));
    ws.on('message', (crudo, binario) => {
      let m;
      try { m = binario ? null : JSON.parse(crudo); } catch { /* no es JSON */ }
      const texto = typeof m?.texto === 'string' ? m.texto.trim() : '';
      if (m?.tipo !== 'mensaje' || !texto || texto.length > 1000) {
        return ws.send(JSON.stringify({ tipo: 'error', mensaje: 'No entiendo ese mensaje' }));
      }
      reparte(ws.sala, { tipo: 'mensaje', de: ws.nombre, texto });
    });
  });
}
