// Un grupo de hilos que se reparten las tareas de una cola.
import { Worker } from 'node:worker_threads';

export class Grupo {
  #archivo;
  #libres = [];
  #todos = new Set();
  #cola = [];
  #cerrado = false;

  constructor(archivo, hilos) {
    this.#archivo = archivo;
    for (let i = 0; i < hilos; i++) this.#contrata();
  }

  #contrata() {
    const hilo = { worker: new Worker(this.#archivo), tarea: null };
    let causa = null;
    hilo.worker.on('message', (respuesta) => {
      const { listo } = hilo.tarea;
      hilo.tarea = null;
      this.#libres.push(hilo);
      this.#reparte();
      listo(respuesta);
    });
    hilo.worker.on('error', (error) => { causa = error; });      // después siempre llega «exit»
    hilo.worker.on('exit', (codigo) => {
      this.#todos.delete(hilo);
      this.#libres = this.#libres.filter((h) => h !== hilo);
      hilo.tarea?.falla(causa ?? new Error(`El hilo terminó con código ${codigo}`));
      if (!this.#cerrado) { this.#contrata(); this.#reparte(); }
    });
    this.#todos.add(hilo);
    this.#libres.push(hilo);
  }

  pedir(encargo) {
    if (this.#cerrado) return Promise.reject(new Error('El grupo está cerrado'));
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
    this.#cerrado = true;
    for (const { falla } of this.#cola.splice(0)) falla(new Error('El grupo está cerrado'));
    await Promise.all([...this.#todos].map((hilo) => hilo.worker.terminate()));
  }
}
