// Tu enrutador. Por dentro, solo lo que Node ya trae.
import http from 'node:http';

const METODOS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

function responderJson(datos, estado = 200) {
  this.statusCode = estado;
  this.setHeader('Content-Type', 'application/json; charset=utf-8');
  this.end(JSON.stringify(datos));
}

export function crearApp() {
  const rutas = [];

  const app = {
    async atiende(req, res) {
      res.json = responderJson;
      const camino = req.url.split('?')[0];
      const ruta = rutas.find((r) => r.metodo === req.method && r.camino === camino);
      if (!ruta) return res.json({ error: 'No existe esa dirección' }, 404);
      await ruta.funcion(req, res);
    },
    escucha(puerto, listo) {
      return http.createServer(app.atiende).listen(puerto, listo);
    },
  };

  for (const metodo of METODOS) {
    app[metodo.toLowerCase()] = (camino, funcion) => {
      rutas.push({ metodo, camino, funcion });
    };
  }
  return app;
}
