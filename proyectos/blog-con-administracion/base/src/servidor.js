// Enciende el blog en http://localhost:3000. Entra en /entrar con ana@blog.local y «girasol amarillo».
import { randomBytes } from 'node:crypto';
import { crearApp } from './app.js';
import { guardar } from './claves.js';
import { crearDatos } from './datos.js';

const datos = crearDatos('blog.db');
if (!datos.todos().length) {
  const a = datos.guardar({ titulo: 'Hola, mundo', cuerpo: 'Mi primer artículo.\n\nTiene dos párrafos.', etiquetas: ['node'] });
  datos.publicar(a.id);
  datos.guardar({ titulo: 'Esto es un borrador', cuerpo: 'Solo lo ves tú.', etiquetas: [] });
}

const app = await crearApp({
  datos,
  admin: { correo: 'ana@blog.local', huella: await guardar(process.env.CLAVE ?? 'girasol amarillo') },
  secreto: process.env.SECRETO ?? randomBytes(32).toString('hex'),
  subidas: 'subidas',
});
app.listen(3000, () => console.log('Abre http://localhost:3000'));
