// Enciende el foro en http://localhost:3000. En /graphql puedes escribir tus propias consultas.
import express from 'express';
import pg from 'pg';
import { crearApp } from './app.ts';
import { crearTablas, deEjemplo } from './tablas.ts';

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
await crearTablas(db);
await deEjemplo(db);
// La página de public/ va delante. Tu API no sabe que existe
express().use(express.static('public')).use(await crearApp({ db })).listen(3000, () => console.log('Abre http://localhost:3000'));
