import { setTimeout as espera } from 'node:timers/promises';

/** Saca tareas de la cola y las hace, unas cuantas a la vez. */
export function crearObrero({ cola, trabaja, aLaVez = 5, cada = 200 }) {
  let sigue = true;

  async function uno() {
    while (sigue) {
      const t = await cola.toma();
      if (!t) { await espera(cada); continue; }
      try { await trabaja(t); } catch (error) { console.error(error); }
      await cola.termina(t);
    }
  }
  const todos = Array.from({ length: aLaVez }, uno);

  return {
    /** Deja de tomar tareas y espera a que acaben las que tiene. */
    async para() { sigue = false; await Promise.all(todos); },
  };
}
