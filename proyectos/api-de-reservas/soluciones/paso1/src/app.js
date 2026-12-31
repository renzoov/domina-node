import express from 'express';
import { z } from 'zod';
import { libres } from './reservas.js';

// Se come de 13:00 a 15:30 y se cena de 20:00 a 22:30, cada media hora
const HORAS = [
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '20:00', '20:30', '21:00', '21:30', '22:00', '22:30',
];
const Cuando = { dia: z.iso.date(), hora: z.enum(HORAS) };
const Consulta = z.object({ ...Cuando, personas: z.coerce.number().int().min(1).max(6) });

const relojDelRestaurante = () => new Date()
  .toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }).replace(' ', 'T');

/** `ahora` da la hora del restaurante: 2026-03-09T12:00:00 */
export function crearApp({ db, ahora = relojDelRestaurante }) {
  const app = express();

  app.get('/disponibilidad', async (req, res) => {
    const r = Consulta.safeParse(req.query);
    if (!r.success) return res.status(400).json({ error: { codigo: 'datos_incorrectos', mensaje: z.prettifyError(r.error) } });
    const { dia, hora, personas } = r.data;
    res.json(await libres(db, { inicio: `${dia}T${hora}:00`, personas }));
  });
  return app;
}
