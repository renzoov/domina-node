// Mira cada flush, y apunta lo que ha cambiado en las tareas. Lo apuntado viaja en ese mismo flush.
import { Apunte, Tarea } from './entidades.js';

export class Historial {
  onFlush({ em, uow }) {
    const apunta = (tarea, texto) => uow.computeChangeSet(em.create(Apunte, { tarea, texto }, { persist: false }));
    for (const { type, meta, entity, payload, originalEntity } of [...uow.getChangeSets()]) {
      if (meta.className !== 'Tarea') continue;
      if (type === 'create') apunta(entity, `creada en ${entity.columna.nombre}`);
      if (type !== 'update') continue;
      if (payload.titulo) apunta(entity, `título: ${originalEntity.titulo} → ${entity.titulo}`);
      if (payload.columna) apunta(entity, `pasa a ${entity.columna.nombre}`);
      if ('asignada' in payload) apunta(entity, entity.asignada ? `la lleva ${entity.asignada.nombre}` : 'sin nadie');
    }
  }
}
