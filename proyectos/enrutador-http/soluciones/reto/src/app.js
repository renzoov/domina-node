// Tu enrutador. Por dentro, solo lo que Node ya trae.
import http from 'node:http';

const METODOS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

function responderJson(datos, estado = 200) {
  const cuerpo = JSON.stringify(datos);
  this.statusCode = estado;
  this.setHeader('Content-Type', 'application/json; charset=utf-8');
  this.setHeader('Content-Length', Buffer.byteLength(cuerpo));
  this.end(cuerpo);                         // con HEAD, Node no envía el cuerpo
}

/** Compara trozo a trozo. Devuelve los parámetros, o null si no es esta ruta. */
function encaja(patron, trozos) {
  const resto = patron.at(-1).startsWith('*');
  if (resto ? trozos.length < patron.length : patron.length !== trozos.length) return null;
  const params = {};
  for (const [i, p] of patron.entries()) {
    if (resto && i === patron.length - 1) {
      const quedan = trozos.slice(i);
      if (!quedan[0]) return null;
      params[p.slice(1)] = quedan.map(decodeURIComponent).join('/');
      break;
    }
    if (p.startsWith(':')) {
      if (!trozos[i]) return null;
      params[p.slice(1)] = decodeURIComponent(trozos[i]);
    } else if (p !== trozos[i]) return null;
  }
  return params;
}

const fallo = (estado, mensaje) => Object.assign(new Error(mensaje), { estado });

/** Lee el cuerpo y lo deja en req.cuerpo. */
export const cuerpoJson = ({ limite = 100_000 } = {}) => async (req, res, sigue) => {
  if (['GET', 'HEAD', 'DELETE'].includes(req.method)) return sigue();
  if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) {
    throw fallo(415, 'El cuerpo debe ser application/json');
  }
  const trozos = [];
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

function responderError(error, res) {
  const estado = error instanceof URIError ? 400 : error.estado ?? 500;
  if (estado >= 500) console.error(error);                    // el detalle, para ti
  if (res.headersSent) return res.destroy();                  // ya no se puede cambiar: que se note
  if (estado === 413) res.setHeader('Connection', 'close');   // no vamos a leer el resto
  res.json({ error: estado >= 500 ? 'Algo falló' : error.message }, estado);
}

export function crearApp() {
  const rutas = [], capas = [];

  async function busca(req, res) {
    const trozos = req.url.split('?')[0].split('/');
    const metodo = req.method === 'HEAD' ? 'GET' : req.method;
    const valen = new Set();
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
  const pasa = async (i, req, res) => {
    if (i === capas.length) return busca(req, res);
    return capas[i](req, res, () => pasa(i + 1, req, res));
  };

  const app = {
    usa(prefijo, otra) {
      if (typeof prefijo === 'function') { capas.push(prefijo); return; }
      capas.push(async (req, res, sigue) => {
        const original = req.url, resto = original.slice(prefijo.length);
        if (!original.startsWith(prefijo) || !/^([/?]|$)/.test(resto)) return sigue();
        req.url = resto.startsWith('/') ? resto : `/${resto}`;
        try { await otra.pasa(req, res); } finally { req.url = original; }
      });
    },
    pasa: (req, res) => pasa(0, req, res),
    async atiende(req, res) {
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

  for (const metodo of METODOS) {
    app[metodo.toLowerCase()] = (camino, funcion) => {
      rutas.push({ metodo, patron: camino.split('/'), funcion });
    };
  }
  return app;
}
