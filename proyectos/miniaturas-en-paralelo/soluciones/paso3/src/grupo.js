// Un grupo de hilos que se reparten las tareas de una cola.
import { Worker } from 'node:worker_threads';

export class Grupo {
  #libres = [];
  #todos = [];
  #cola = [];

  constructor(archivo, hilos) {
    for (let i = 0; i < hilos; i++) {
      const hilo = { worker: new Worker(archivo), tarea: null };
      hilo.worker.on('message', (respuesta) => {
        const { listo } = hilo.tarea;
        hilo.tarea = null;
        this.#libres.push(hilo);
        this.#reparte();
        listo(respuesta);
      });
      this.#todos.push(hilo);
      this.#libres.push(hilo);
    }
  }

  pedir(encargo) {
    return new Promise((listo, falla) => {
      this.#cola.push({ encargo, listo, falla });
      this.#reparte();
    });
  }

  #reparte() {
    while (this.#cola.length && this.#libres.length) {
      const hilo = this.#libres.pop();
      hilo.tarea = this.#cola.shift();
      hilo.worker.postMessage(hilo.tarea.encargo);
    }
  }

  async cerrar() {
    await Promise.all(this.#todos.map((hilo) => hilo.worker.terminate()));
  }
}
