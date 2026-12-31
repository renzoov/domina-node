// Tu enrutador. Por dentro, solo lo que Node ya trae.
import http from 'node:http';

const METODOS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

function responderJson(datos, estado = 200) {
  this.statusCode = estado;
  this.setHeader('Content-Type', 'application/json; charset=utf-8');
  this.end(JSON.stringify(datos));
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
  const rutas = [];

  const app = {
    async atiende(req, res) {
      res.json = responderJson;
      const [camino, consulta = ''] = req.url.split('?');
      req.consulta = new URLSearchParams(consulta);
      const trozos = camino.split('/');
      try {
        for (const ruta of rutas) {
          const params = ruta.metodo === req.method && encaja(ruta.patron, trozos);
          if (!params) continue;
          req.params = params;
          return await ruta.funcion(req, res);
        }
      } catch (error) {
        if (error instanceof URIError) return res.json({ error: 'Dirección mal escrita' }, 400);
        throw error;
      }
      res.json({ error: 'No existe esa dirección' }, 404);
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
