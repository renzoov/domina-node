// Enciende el blog en http://localhost:3000. Entra en /entrar con ana@blog.local y «girasol amarillo».
import { randomBytes } from 'node:crypto';
import { crearApp } from './app.js';
import { guardar } from './claves.js';
import { crearDatos } from './datos.js';

const datos = crearDatos('blog.db');
if (!datos.todos().length) {
  const ejemplos = [
    ['Pan de masa madre, sin prisa', ['pan', 'recetas'], 'Harina, agua, sal y un día de espera. No hace falta nada más, aunque las tiendas digan lo contrario.\n\nEl truco no está en amasar, sino en dejarlo en paz. Mezclas por la noche, das cuatro pliegues por la mañana y te olvidas hasta la tarde.\n\nEl primero me salió plano como una suela. El quinto ya se dejaba cortar en rebanadas. Apunta lo que haces: es la única receta que sirve en tu cocina.'],
    ['Lo que aprendí en un año de huerto', ['huerto'], 'Que el tomate no perdona un descuido y que el calabacín perdona demasiado.\n\nEmpecé con doce plantas distintas y acabé cuidando cuatro. Con cuatro se aprende más: ves cuándo tienen sed antes de que se caigan.\n\nEste año planto menos y riego mejor.'],
    ['Tres libros para el invierno', ['libros'], 'Uno largo para las tardes de lluvia, uno corto para el tren y uno que ya leí y me espera cada diciembre.\n\nNo son novedades. Un buen libro de invierno no tiene prisa por ser el último.\n\nSi solo te da tiempo a uno, que sea el corto.'],
  ];
  for (const [titulo, etiquetas, cuerpo] of ejemplos) datos.publicar(datos.guardar({ titulo, cuerpo, etiquetas }).id);
  datos.guardar({ titulo: 'Ideas para la primavera', cuerpo: 'Esto es un borrador: solo lo ves tú.', etiquetas: ['huerto'] });
}

const app = await crearApp({
  datos,
  admin: { correo: 'ana@blog.local', huella: await guardar(process.env.CLAVE ?? 'girasol amarillo') },
  secreto: process.env.SECRETO ?? randomBytes(32).toString('hex'),
  subidas: 'subidas',
});
app.listen(3000, () => console.log('Abre http://localhost:3000'));
