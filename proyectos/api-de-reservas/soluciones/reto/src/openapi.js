// La documentación sale de los mismos esquemas que validan: no se puede quedar vieja.
import { z } from 'zod';

const de = (x, io) => {
  const { $schema, ...resto } = z.toJSONSchema(x, { io });
  return resto;
};
const cita = (nombre) => ({ 'application/json': { schema: { $ref: `#/components/schemas/${nombre}` } } });
const mal = (description) => ({ description, content: cita('Error') });
const enRuta = [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }];

export function documento({ Consulta, NuevaReserva, Reserva, Dia }) {
  const consulta = (esquema) => {
    const { properties, required = [] } = de(esquema, 'input');
    return Object.entries(properties).map(([name, schema]) => (
      { name, in: 'query', required: required.includes(name), schema }));
  };
  const lista = (nombre) => ({ 'application/json': { schema: { type: 'array', items: { $ref: `#/components/schemas/${nombre}` } } } });
  return {
    openapi: '3.1.0',
    info: { title: 'API de reservas', version: '1.0.0' },
    security: [{ token: [] }],
    paths: {
      '/disponibilidad': { get: { summary: 'Mesas libres', security: [], parameters: consulta(Consulta), responses: { 200: { description: 'Las mesas donde caben', content: lista('Mesa') }, 400: mal('La consulta no vale') } } },
      '/espera': { post: { summary: 'Apuntarse a la lista de espera', requestBody: { required: true, content: cita('NuevaReserva') }, responses: { 201: { description: 'En la lista', content: cita('Espera') }, 400: mal('Datos incorrectos'), 401: mal('Falta el token'), 409: mal('Queda una mesa') } } },
      '/reservas': {
        get: { summary: 'Tus reservas, o todas si eres de la sala', parameters: consulta(Dia), responses: { 200: { description: 'Las reservas', content: lista('Reserva') }, 400: mal('El día no vale'), 401: mal('Falta el token') } },
        post: { summary: 'Reservar', requestBody: { required: true, content: cita('NuevaReserva') }, responses: { 201: { description: 'Reservada', content: cita('Reserva') }, 400: mal('Datos incorrectos'), 401: mal('Falta el token'), 409: mal('No queda sitio') } },
      },
      '/reservas/{id}': {
        get: { summary: 'Ver una', parameters: enRuta, responses: { 200: { description: 'La reserva', content: cita('Reserva') }, 401: mal('Falta el token'), 404: mal('No existe') } },
        put: { summary: 'Cambiarla', parameters: enRuta, requestBody: { required: true, content: cita('NuevaReserva') }, responses: { 200: { description: 'Cambiada', content: cita('Reserva') }, 400: mal('Datos incorrectos'), 401: mal('Falta el token'), 404: mal('No existe'), 409: mal('No queda sitio, o está cancelada') } },
        delete: { summary: 'Cancelarla', parameters: enRuta, responses: { 204: { description: 'Cancelada' }, 401: mal('Falta el token'), 404: mal('No existe'), 409: mal('Ya es tarde') } },
      },
    },
    components: {
      securitySchemes: { token: { type: 'http', scheme: 'bearer' } },
      schemas: {
        NuevaReserva: de(NuevaReserva, 'input'), Reserva: de(Reserva, 'output'),
        Mesa: { type: 'object', properties: { id: { type: 'integer' }, sillas: { type: 'integer' } }, required: ['id', 'sillas'] },
        Espera: { type: 'object', properties: { puesto: { type: 'integer' } }, required: ['puesto'] },
        Error: { type: 'object', properties: { error: { type: 'object', properties: { codigo: { type: 'string' }, mensaje: { type: 'string' } }, required: ['codigo', 'mensaje'] } }, required: ['error'] },
      },
    },
  };
}
