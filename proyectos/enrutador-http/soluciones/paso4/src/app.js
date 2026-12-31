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
  if (patron.length !== trozos.length) return null;
  const params = {};
  for (const [i, p] of patron.entries()) {
    if (p.startsWith(':')) {
      if (!trozos[i]) return null;
      params[p.slice(1)] = decodeURIComponent(trozos[i]);
    } else if (p !== trozos[i]) return null;
  }
  return params;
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
    usa(funcion) { capas.push(funcion); },
    async atiende(req, res) {
      res.json = responderJson;
      req.consulta = new URLSearchParams(req.url.split('?')[1]);
      try {
        await pasa(0, req, res);
      } catch (error) {
        if (error instanceof URIError) return res.json({ error: 'Dirección mal escrita' }, 400);
        throw error;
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
