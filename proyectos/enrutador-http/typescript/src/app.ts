// Tu enrutador, con tipos. Por dentro, solo lo que Node ya trae.
import http, { type IncomingMessage, type Server, type ServerResponse } from 'node:http';

/** Saca los parámetros del camino: '/notas/:id' da { id: string }. TypeScript lee el texto letra a letra. */
export type ParamsDe<Camino extends string> =
  string extends Camino ? Record<string, string>
    : Camino extends `${string}:${infer Nombre}/${infer Resto}` ? { [P in Nombre | keyof ParamsDe<Resto>]: string }
      : Camino extends `${string}:${infer Nombre}` ? { [P in Nombre]: string }
        : {};

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** La petición de Node, con lo que le añade el enrutador. */
export interface Peticion<Params = Record<string, string>> extends IncomingMessage {
  url: string;
  method: string;
  params: Params;
  consulta: URLSearchParams;
  cuerpo: unknown;                          // viene de fuera: hay que mirarlo antes de usarlo
}
export interface Respuesta extends ServerResponse {
  json(datos: unknown, estado?: number): void;
}
export type Funcion<Params = Record<string, string>> = (req: Peticion<Params>, res: Respuesta) => unknown;
export type Capa = (req: Peticion, res: Respuesta, sigue: () => Promise<unknown>) => unknown;
type Registra = <Camino extends string>(camino: Camino, funcion: Funcion<ParamsDe<Camino>>) => void;

export interface App {
  get: Registra;
  post: Registra;
  put: Registra;
  patch: Registra;
  delete: Registra;
  usa(capa: Capa): void;
  usa(prefijo: string, otra: App): void;
  pasa(req: Peticion, res: Respuesta): Promise<unknown>;
  atiende(req: IncomingMessage, res: ServerResponse): Promise<void>;
  escucha(puerto: number, listo?: () => void): Server;
}

function responderJson(this: Respuesta, datos: unknown, estado = 200): void {
  const cuerpo = JSON.stringify(datos);
  this.statusCode = estado;
  this.setHeader('Content-Type', 'application/json; charset=utf-8');
  this.setHeader('Content-Length', Buffer.byteLength(cuerpo));
  this.end(cuerpo);                         // con HEAD, Node no envía el cuerpo
}

/** Compara trozo a trozo. Devuelve los parámetros, o null si no es esta ruta. */
function encaja(patron: string[], trozos: string[]): Record<string, string> | null {
  if (patron.length !== trozos.length) return null;
  const params: Record<string, string> = {};
  for (const [i, p] of patron.entries()) {
    const trozo = trozos[i];
    if (p.startsWith(':')) {
      if (!trozo) return null;
      params[p.slice(1)] = decodeURIComponent(trozo);
    } else if (p !== trozo) return null;
  }
  return params;
}

const fallo = (estado: number, mensaje: string) => Object.assign(new Error(mensaje), { estado });

/** Lee el cuerpo y lo deja en req.cuerpo. */
export const cuerpoJson = ({ limite = 100_000 } = {}): Capa => async (req, res, sigue) => {
  if (['GET', 'HEAD', 'DELETE'].includes(req.method)) return sigue();
  if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) {
    throw fallo(415, 'El cuerpo debe ser application/json');
  }
  const trozos: Buffer[] = [];
  let tamano = 0;
  for await (const trozo of req.iterator({ destroyOnReturn: false })) {
    tamano += trozo.length;
    if (tamano > limite) throw fallo(413, 'El cuerpo es demasiado grande');
    trozos.push(trozo);
  }
  try {
    req.cuerpo = JSON.parse(Buffer.concat(trozos).toString('utf8'));
  } catch {
    throw fallo(400, 'El JSON está mal escrito');
  }
  return sigue();
};

// En JavaScript se puede lanzar cualquier cosa, así que un error llega como unknown
function estadoDe(error: unknown): number {
  if (error instanceof URIError) return 400;
  const conEstado = error instanceof Error && 'estado' in error;
  return conEstado && typeof error.estado === 'number' ? error.estado : 500;
}
function responderError(error: unknown, res: Respuesta): void {
  const estado = estadoDe(error);
  if (estado >= 500) console.error(error);                    // el detalle, para ti
  if (res.headersSent) { res.destroy(); return; }             // ya no se puede cambiar: que se note
  if (estado === 413) res.setHeader('Connection', 'close');   // no vamos a leer el resto
  res.json({ error: estado < 500 && error instanceof Error ? error.message : 'Algo falló' }, estado);
}

export function crearApp(): App {
  const rutas: { metodo: Metodo; patron: string[]; funcion: Funcion }[] = [];
  const capas: Capa[] = [];

  async function busca(req: Peticion, res: Respuesta): Promise<unknown> {
    const trozos = sinConsulta(req.url).split('/');
    const metodo = req.method === 'HEAD' ? 'GET' : req.method;
    const valen = new Set<string>();
    for (const ruta of rutas) {
      const params = encaja(ruta.patron, trozos);
      if (!params) continue;
      if (ruta.metodo !== metodo) { valen.add(ruta.metodo); continue; }
      req.params = params;
      return ruta.funcion(req, res);
    }
    if (!valen.size) return res.json({ error: 'No existe esa dirección' }, 404);
    if (valen.has('GET')) valen.add('HEAD');
    res.setHeader('Allow', [...valen].sort().join(', '));
    res.json({ error: `Aquí no vale ${req.method}` }, 405);
  }

  // Cada capa recibe una función que llama a la siguiente. La última es el buscador de rutas.
  const pasa = async (i: number, req: Peticion, res: Respuesta): Promise<unknown> => {
    const capa = capas[i];
    if (!capa) return busca(req, res);
    return capa(req, res, () => pasa(i + 1, req, res));
  };

  const registra = (metodo: Metodo): Registra => (camino, funcion) => {
    // En la lista caben rutas con parámetros distintos: aquí se olvida cuáles tenía cada una
    rutas.push({ metodo, patron: camino.split('/'), funcion: funcion as Funcion });
  };

  // Dos formas de llamarla: con una capa, o con un prefijo y otra app
  function usa(capa: Capa): void;
  function usa(prefijo: string, otra: App): void;
  function usa(primero: Capa | string, otra?: App): void {
    if (typeof primero === 'function') { capas.push(primero); return; }
    if (!otra) throw new TypeError(`Falta la app de ${primero}`);
    capas.push(async (req, res, sigue) => {
      const original = req.url, resto = original.slice(primero.length);
      if (!original.startsWith(primero) || !/^([/?]|$)/.test(resto)) return sigue();
      req.url = resto.startsWith('/') ? resto : `/${resto}`;
      try { await otra.pasa(req, res); } finally { req.url = original; }
    });
  }

  const app: App = {
    get: registra('GET'),
    post: registra('POST'),
    put: registra('PUT'),
    patch: registra('PATCH'),
    delete: registra('DELETE'),
    usa,
    pasa: (req, res) => pasa(0, req, res),
    async atiende(entra, sale) {
      // El único sitio donde la petición de Node pasa a ser la nuestra: aquí se le añade lo que falta
      const req = entra as Peticion, res = sale as Respuesta;
      res.json = responderJson;
      req.consulta = new URLSearchParams(req.url.split('?')[1]);
      try {
        await pasa(0, req, res);
      } catch (error) {
        responderError(error, res);
      }
    },
    escucha(puerto, listo) {
      return http.createServer(app.atiende).listen(puerto, listo);
    },
  };
  return app;
}

const sinConsulta = (url: string) => url.replace(/\?.*$/s, '');
