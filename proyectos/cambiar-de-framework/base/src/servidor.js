// La API de tareas, en http://localhost:3000/tareas. Para escribir hace falta la cabecera X-Clave: secreta
import { crearExpress } from './express.js';

crearExpress().listen(3000, () => console.log('Con Express, en http://localhost:3000/tareas'));
