import { MikroORM } from '@mikro-orm/postgresql';
import { Etiqueta, Nota, Persona } from './mikro-entidades.mjs';

export async function abrir(mirar = () => {}) {
  const orm = await MikroORM.init({
    clientUrl: process.env.DATABASE_URL, entities: [Persona, Nota, Etiqueta],
    debug: ['query'], colors: false, logger: (t) => /pg_database|\] (begin|commit)/.test(t) || mirar(t.replace('[query] ', '').replace(/ \[took.*/, '')),
  });
  return {
    async listar({ hecha, etiqueta } = {}) {
      const filtro = { ...(hecha !== undefined && { hecha }), ...(etiqueta && { etiquetas: { nombre: etiqueta } }) };
      const filas = await orm.em.fork().find(Nota, filtro, { populate: ['persona', 'etiquetas'], orderBy: { id: 'asc' } });
      return filas.map((n) => ({ id: n.id, texto: n.texto, persona: n.persona?.nombre ?? null, etiquetas: n.etiquetas.getItems().map((e) => e.nombre).sort() }));
    },
    async crear({ texto, personaId }) {
      const em = orm.em.fork(), nota = em.create(Nota, { texto, persona: personaId });
      await em.flush();
      return nota.id;
    },
    cerrar: () => orm.close(),
  };
}
