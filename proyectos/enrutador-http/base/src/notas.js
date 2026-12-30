// Una API de notas hecha con tu enrutador. Crece contigo: descomenta cada parte cuando llegues a su paso.
import { crearApp } from './app.js';

const notas = new Map([['1', { id: '1', texto: 'Comprar pan' }]]);
const app = crearApp();

// Paso 1
// app.get('/notas', (req, res) => res.json([...notas.values()]));

// Paso 2
// app.get('/notas/:id', (req, res) => res.json(notas.get(req.params.id) ?? null));

// Paso 5: añade cuerpoJson al import de arriba
// app.usa(cuerpoJson());
// app.post('/notas', (req, res) => {
//   const id = String(notas.size + 1);
//   notas.set(id, { id, texto: req.cuerpo.texto });
//   res.json(notas.get(id), 201);
// });

app.escucha(3000, () => console.log('Abre http://localhost:3000/notas'));
