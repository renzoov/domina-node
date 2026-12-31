// Una API de notas hecha con tu enrutador.
import { crearApp, cuerpoJson } from './app.ts';

interface Nota { id: string; texto: string }

const notas = new Map<string, Nota>([['1', { id: '1', texto: 'Comprar pan' }]]);
const app = crearApp();

app.get('/notas', (req, res) => res.json([...notas.values()]));
app.get('/notas/:id', (req, res) => res.json(notas.get(req.params.id) ?? null));

app.usa(cuerpoJson());
app.post('/notas', (req, res) => {
  const { cuerpo } = req;                   // unknown: TypeScript no deja usarlo sin mirarlo
  if (typeof cuerpo !== 'object' || !cuerpo || !('texto' in cuerpo) || typeof cuerpo.texto !== 'string') {
    return res.json({ error: 'Falta el texto' }, 400);
  }
  const nota: Nota = { id: String(notas.size + 1), texto: cuerpo.texto };
  notas.set(nota.id, nota);
  res.json(nota, 201);
});

app.escucha(3000, () => console.log('Abre http://localhost:3000/notas'));
