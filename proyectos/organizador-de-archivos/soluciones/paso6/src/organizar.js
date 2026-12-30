// Decide a dónde va cada archivo, y lo mueve.
import { appendFile, link, mkdir, readFile, readdir, rename, rm, rmdir, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname, extname, join, parse } from 'node:path';

export const TIPOS = {
  imagenes: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'],
  documentos: ['.pdf', '.txt', '.md', '.docx', '.xlsx'],
  audio: ['.mp3', '.wav', '.ogg'],
  video: ['.mp4', '.mov', '.webm'],
  comprimidos: ['.zip', '.gz', '.7z', '.rar'],
};

/** 'playa.JPG' → 'imagenes' */
export function tipoDe(nombre) {
  const extension = extname(nombre).toLowerCase();
  return Object.keys(TIPOS).find((tipo) => TIPOS[tipo].includes(extension)) ?? 'otros';
}

const FORMAS = {
  tipo: (nombre) => tipoDe(nombre),
  async fecha(nombre, carpeta) {
    const { mtime } = await stat(join(carpeta, nombre));
    return join(String(mtime.getFullYear()), String(mtime.getMonth() + 1).padStart(2, '0'));
  },
};

/** Un nombre que nadie usa: a.png, a (2).png, a (3).png… */
async function libre(carpeta, destino, nombre, ocupados) {
  if (!ocupados.has(destino)) {
    const hay = await readdir(join(carpeta, destino)).catch(() => []);      // aún no existe: no hay nada
    ocupados.set(destino, new Set(hay.map((n) => n.toLowerCase())));
  }
  const usados = ocupados.get(destino), { name, ext } = parse(nombre);
  let elegido = nombre;
  for (let n = 2; usados.has(elegido.toLowerCase()); n++) elegido = `${name} (${n})${ext}`;
  usados.add(elegido.toLowerCase());
  return join(destino, elegido);
}

/** Qué se movería: [{ de: 'playa.JPG', a: 'imagenes/playa.JPG' }]. No toca nada. */
export async function planear(carpeta, { por = 'tipo' } = {}) {
  if (!Object.hasOwn(FORMAS, por)) throw new RangeError(`No sé ordenar por «${por}». Vale: ${Object.keys(FORMAS).join(', ')}`);
  const entradas = await readdir(carpeta, { withFileTypes: true });
  const nombres = entradas.filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name).sort();
  const plan = [], ocupados = new Map();
  for (const nombre of nombres) {
    plan.push({ de: nombre, a: await libre(carpeta, await FORMAS[por](nombre, carpeta), nombre, ocupados) });
  }
  return plan;
}

/** Mueve sin pisar. rename sustituye lo que haya; crear un enlace, en cambio, falla si el nombre está ocupado. */
async function mover(de, a) {
  await mkdir(dirname(a), { recursive: true });
  try {
    await link(de, a);
  } catch (error) {
    if (!['EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].includes(error.code)) throw error;
    // Hay discos sin enlaces, como muchas memorias USB: se comprueba antes, que es algo menos seguro
    if (await stat(a).then(() => true, () => false)) throw Object.assign(new Error('Ya existe'), { code: 'EEXIST' });
    return rename(de, a);
  }
  await unlink(de);
}

const DIARIO = '.organizador.jsonl';

/** Hace lo que dice el plan. Si uno falla, sigue con los demás. */
export async function aplicar(carpeta, plan) {
  const hechos = [], fallos = [], vez = Date.now();
  for (const { de, a } of plan) {
    try {
      await mover(join(carpeta, de), join(carpeta, a));
      await appendFile(join(carpeta, DIARIO), `${JSON.stringify({ vez, de, a })}\n`);      // uno a uno: si se corta, se sabe hasta dónde
      hechos.push({ de, a });
    } catch (error) {
      fallos.push({ de, a, motivo: error.code ?? error.message });
    }
  }
  return { movidos: hechos.length, fallos };
}

/** Borra la carpeta si quedó vacía, y la de encima también. rmdir falla si hay algo dentro: así nunca borra nada tuyo. */
async function quitarVacias(carpeta, dentro) {
  for (let d = dentro; d !== '.'; d = dirname(d)) {
    try { await rmdir(join(carpeta, d)); } catch { return; }
  }
}

/** Devuelve a su sitio lo que se movió la última vez. */
export async function deshacer(carpeta) {
  const diario = join(carpeta, DIARIO);
  const texto = await readFile(diario, 'utf8').catch((error) => { if (error.code === 'ENOENT') return ''; throw error; });
  const apuntes = texto.split('\n').filter(Boolean).map((linea) => JSON.parse(linea));
  const ultima = apuntes.at(-1)?.vez, fallos = [];
  let movidos = 0;
  for (const { de, a } of apuntes.filter((x) => x.vez === ultima).reverse()) {
    try {
      await mover(join(carpeta, a), join(carpeta, de));
      movidos++;
      await quitarVacias(carpeta, dirname(a));
    } catch (error) {
      fallos.push({ de: a, a: de, motivo: error.code ?? error.message });
    }
  }
  const quedan = apuntes.filter((x) => x.vez !== ultima);
  if (quedan.length) await writeFile(diario, quedan.map((x) => `${JSON.stringify(x)}\n`).join(''));
  else await rm(diario, { force: true });
  return { movidos, fallos };
}
