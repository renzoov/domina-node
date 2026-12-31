// Dos páginas: / (WebSockets a mano) y /salas.html (Socket.IO). Con PUERTO=3001 arrancas una segunda copia.
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { ponerChat } from './chat-ws.ts';
import { crearHistorial } from './historial.ts';
import { conectar } from './redis.ts';
import { ponerSalas } from './salas.ts';

const app = express();
app.use(express.static(path.join(import.meta.dirname, '../public')));
const servidor = http.createServer(app), puerto = Number(process.env.PUERTO ?? 3000);

ponerChat(servidor);
await ponerSalas(servidor, { historial: crearHistorial('chat.db'), redis: await conectar(process.env.REDIS_URL) });
servidor.listen(puerto, () => console.log(`Abre http://localhost:${puerto}`));
