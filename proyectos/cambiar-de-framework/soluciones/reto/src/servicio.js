// Lo que la API sabe hacer. Aquí no hay peticiones ni respuestas: sirve para cualquier framework.
import { z } from 'zod';

export class ErrorApi extends Error {
  constructor(estado, codigo, mensaje) { super(mensaje); Object.assign(this, { estado, codigo }); }
}

const titulo = z.string().trim().min(1).max(100);
const Nueva = z.strictObject({ titulo, hecha: z.boolean().default(false) });
const Cambios = z.strictObject({ titulo, hecha: z.boolean() }).partial()
  .refine((c) => Object.keys(c).length > 0, 'Di qué cambia');
const Lista = z.object({
  hecha: z.enum(['true', 'false']).optional(),
  pagina: z.coerce.number().int().min(1).default(1),
});
const SoloHechas = z.object({ hecha: z.literal('true', 'Para borrar las hechas, añade ?hecha=true') });
const POR_PAGINA = 10;

const lee = (esquema, datos) => {
  const r = esquema.safeParse(datos);
  if (!r.success) throw new ErrorApi(400, 'datos_incorrectos', z.prettifyError(r.error));
  return r.data;
};

export function crearServicio() {
  const tareas = new Map();
  let ultimo = 0;
  const ver = (id) => {
    const t = tareas.get(String(id));
    if (!t) throw new ErrorApi(404, 'no_existe', 'Esa tarea no existe');
    return t;
  };
  return {
    ver,
    listar(consulta) {
      const { hecha, pagina } = lee(Lista, consulta);
      const vale = (t) => hecha === undefined || String(t.hecha) === hecha;
      const todas = [...tareas.values()].filter(vale), desde = (pagina - 1) * POR_PAGINA;
      return { tareas: todas.slice(desde, desde + POR_PAGINA), total: todas.length, pagina };
    },
    crear(datos) {
      const bien = lee(Nueva, datos);           // primero validar: si no, se salta números
      const t = { id: ++ultimo, ...bien };
      tareas.set(String(t.id), t);
      return t;
    },
    cambiar(id, datos) { return Object.assign(ver(id), lee(Cambios, datos)); },
    borrar(id) { ver(id); tareas.delete(String(id)); },
    borrarHechas(consulta) {
      lee(SoloHechas, consulta);
      const hechas = [...tareas].filter(([, t]) => t.hecha);
      for (const [id] of hechas) tareas.delete(id);
      return { borradas: hechas.length };
    },
  };
}

export const CLAVE = process.env.CLAVE ?? 'secreta';
/** Leer es libre. Para escribir hace falta la clave */
export function exigeClave(metodo, clave) {
  if (['GET', 'HEAD'].includes(metodo) || clave === CLAVE) return;
  throw new ErrorApi(401, 'sin_clave', 'Falta la clave, o no es esa');
}

/** Cualquier error, convertido en lo que la API promete. */
export function aRespuesta(error) {
  if (error instanceof ErrorApi) {
    return [error.estado, { error: { codigo: error.codigo, mensaje: error.message } }];
  }
  console.error(error);
  return [500, { error: { codigo: 'interno', mensaje: 'Algo falló' } }];
}
