// Tu enrutador. Por dentro, solo lo que Node ya trae.
import http from 'node:http';

export function crearApp() {
  const app = {
    async atiende(req, res) {
      res.statusCode = 501;
      res.end('Todavía no hay enrutador');
    },
    escucha(puerto, listo) {
      return http.createServer(app.atiende).listen(puerto, listo);
    },
  };
  return app;
}
