import { setTimeout as espera } from 'node:timers/promises';

/** Saca tareas de la cola y las hace, unas cuantas a la vez. */
export function crearObrero({ cola, trabaja, aLaVez = 5, cada = 200 }) {
  let sigue = true;

  async function uno() {
    while (sigue) {
      const t = await cola.toma();
      if (!t) { await espera(cada); continue; }
      try { await trabaja(t); } catch (error) { await cola.falla(t, error); continue; }
      await cola.termina(t);
    }
  }
  async function ordena() {
    while (sigue) {
      await cola.despierta();
      await cola.rescata();
      await espera(cada);
    }
  }
  const todos = [...Array.from({ length: aLaVez }, uno), ordena()];

  return {
    /** Deja de tomar tareas y espera a que acaben las que tiene. */
    async para() { sigue = false; await Promise.all(todos); },
  };
}
