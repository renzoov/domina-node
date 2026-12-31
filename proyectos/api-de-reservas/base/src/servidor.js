// Enciende la API en http://localhost:3000. «npm start» pone la dirección de PostgreSQL en DATABASE_URL.
import express from 'express';
import pg from 'pg';
import { crearApp } from './app.js';
import { migrar } from './migrar.js';
import { estrenar } from './personas.js';

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
await migrar(db);
await estrenar(db).catch((error) => {
  if (error.code !== '42P01') throw error;                 // esa tabla no existe
  console.log('Todavía no hay tablas: se crean en el paso 1.');
});
// La página de public/ va delante. Tu API no sabe que existe
express().use(express.static('public')).use(crearApp({ db })).listen(3000, () => console.log('Abre http://localhost:3000'));
