import path from 'node:path';
import { randomUUID } from 'node:crypto';
import express from 'express';
import { z } from 'zod';

const Boletin = z.object({
  asunto: z.string().trim().min(1).max(150),
  texto: z.string().trim().min(1),
  para: z.array(z.string().trim().toLowerCase().pipe(z.email()))
    .min(1).max(10_000).transform((lista) => [...new Set(lista)]),
  cuando: z.iso.datetime({ offset: true, error: 'Una fecha con su zona: 2030-03-11T09:00:00Z' })
    .transform((t) => Date.parse(t)).refine((ms) => ms > Date.now(), 'Esa hora ya pasó').optional(),
});

export function crearApp({ cola }) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(express.static(path.join(import.meta.dirname, '../public')));

  app.post('/boletines', async (req, res) => {
    const r = Boletin.safeParse(req.body);
    if (!r.success) {
      const campos = z.flattenError(r.error).fieldErrors;
      return res.status(400).json({ error: 'Revisa el boletín', campos });
    }
    const { asunto, texto, para, cuando } = r.data, trae = req.get('Idempotency-Key');
    if (trae !== undefined && !/^[\w-]{8,64}$/.test(trae)) {
      const error = 'La Idempotency-Key lleva de 8 a 64 letras, números o guiones';
      return res.status(400).json({ error });
    }
    const envio = trae ?? randomUUID();
    // Ya lo teníamos: misma respuesta, y no se apunta nada
    if (trae && (await cola.progreso(envio))) {
      return res.status(202).json({ envio, correos: para.length });
    }
    await cola.pon(para.map((p) => ({ envio, para: p, asunto, texto })), { cuando });
    res.status(202).json({ envio, correos: para.length });
  });

  app.get('/boletines/:envio', async (req, res) => {
    const p = await cola.progreso(req.params.envio);
    p ? res.json(p) : res.status(404).json({ error: 'No existe ese envío' });
  });
  app.post('/boletines/:envio/reintentar', async (req, res) => {
    res.status(202).json({ correos: await cola.reintenta(req.params.envio) });
  });
  return app;
}
