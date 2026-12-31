import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const comun = { id: z.string(), enunciado: z.string(), bien: z.string(), mal: z.string().default('Todavía no. Vuelve a intentarlo.') };
export const ejercicio = z.discriminatedUnion('tipo', [
  /** Elige la respuesta */
  z.object({ tipo: z.literal('elige'), ...comun, codigo: z.string().optional(), opciones: z.array(z.string()).min(2), correcta: z.number() }),
  /** Se escriben en el orden correcto; la página los desordena */
  z.object({ tipo: z.literal('orden'), ...comun, rotulo: z.enum(['Sé el event loop', 'Sigue la petición', 'Ponlo en orden']).default('Ponlo en orden'), codigo: z.string().optional(), pasos: z.array(z.string()).min(3) }),
  /** Se comprueba ejecutándolo. `prueba` se añade al final del código del alumno */
  z.object({ tipo: z.literal('funciona'), ...comun, /** Con decoradores, programa.ts */ archivo: z.string().optional(), inicio: z.string(), solucion: z.string(), prueba: z.string().default(''), salida: z.string(), archivos: z.record(z.string(), z.string()).optional(), args: z.array(z.string()).optional(), /** Lo que se escribe en la terminal mientras corre */ entrada: z.string().optional(), /** Los datos con que empieza: ver `conBase` */ base: z.string().optional(), pistas: z.array(z.string()).min(1), /** Lo que no vale, aunque la salida sea correcta */ veto: z.string().optional(), aviso: z.string().optional() }),
  /** Funciona, pero esconde un problema. Se señala la línea, contando desde 1 */
  z.object({ tipo: z.literal('detective'), ...comun, codigo: z.string(), linea: z.number() }),
  /** Se arma una orden de terminal o un texto con piezas */
  z.object({ tipo: z.literal('comando'), ...comun, piezas: z.array(z.string()).min(2), sobran: z.array(z.string()).default([]) }),
]);
export type Ejercicio = z.infer<typeof ejercicio>;

const lecciones = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/lecciones' }),
  schema: z.object({
    minutos: z.number(),
    /** Lo que abre la lección, debajo del título */
    intro: z.string(),
    /** Para los buscadores */
    resumen: z.string().max(170),
    ejercicios: z.array(ejercicio).min(3).refine((e) => new Set(e.map((x) => x.id)).size === e.length, 'Dos ejercicios con el mismo id'),
  }),
});
/** Con `boceto`, el código no es el que queda al final. Con `reto`, no hay código: lo escribe quien aprende */
const trozos = z.array(z.object({ titulo: z.string(), archivo: z.string(), texto: z.string(), codigo: z.string().optional(), boceto: z.boolean().default(false), reto: z.boolean().default(false) }).refine((x) => x.reto !== Boolean(x.codigo), 'Un trozo lleva código o es un reto')).default([]);
/** Guías de los proyectos. El código está en proyectos/<slug> */
const proyectos = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/proyectos' }),
  schema: z.object({
    minutos: z.number(),
    pregunta: z.string(),
    /** La orden que enseña el programa funcionando */ probar: z.string(),
    /** Si hace falta `npm install` */ instala: z.boolean().default(false),
    pasos: z.array(z.object({ titulo: z.string(), explica: z.array(z.string()).min(1), haz: z.array(z.string()).min(1), /** Lo que se envía y lo que se dibuja, trozo a trozo */ servidor: trozos, plantillas: trozos, /** Clases que ya tienen diseño, y qué son */ clases: z.array(z.tuple([z.string(), z.string()])).default([]), /** Lecciones que ayudan, como 8-3 */ repasa: z.array(z.string()).default([]), pistas: z.array(z.string()).min(2), bien: z.string() })).min(3),
    /** «Ahora tú solo»: qué se quiere conseguir, sin código ni pistas. Lo que comprueba está en pruebas/reto.mjs */ reto: z.object({ titulo: z.string(), cuenta: z.string(), pide: z.array(z.string()).min(2) }),
    /** El proyecto terminado en TypeScript, en proyectos/<slug>/typescript. `rompe` es un error que TypeScript ve: su mensaje lo saca «npm run proyectos» */
    ts: z.object({ cuenta: z.string(), cambios: z.array(z.object({ titulo: z.string(), archivo: z.string(), texto: z.string(), codigo: z.string() })).min(3), rompe: z.object({ archivo: z.string(), texto: z.string(), cambia: z.string(), por: z.string() }) }).optional(),
    ideas: z.array(z.string()).min(2),
  }),
});
export const collections = { lecciones, proyectos };
