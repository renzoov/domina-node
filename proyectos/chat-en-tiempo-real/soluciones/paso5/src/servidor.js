// Dos páginas: / (WebSockets a mano) y /salas.html (Socket.IO). Con PUERTO=3001 arrancas una segunda copia.
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { crearHistorial } from './historial.js';
import { ponerChat } from './chat-ws.js';
import { ponerSalas } from './salas.js';

const app = express();
app.use(express.static(path.join(import.meta.dirname, '../public')));
const servidor = http.createServer(app), puerto = Number(process.env.PUERTO ?? 3000);

ponerChat(servidor);
ponerSalas(servidor, { historial: crearHistorial('chat.db') });
servidor.listen(puerto, () => console.log(`Abre http://localhost:${puerto}`));
