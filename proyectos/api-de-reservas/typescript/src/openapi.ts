// La documentación sale de los mismos esquemas que validan: no se puede quedar vieja.
import { z } from 'zod';

type Esquemas = Record<'Consulta' | 'NuevaReserva' | 'Reserva' | 'Dia', z.ZodType>;

const de = (x: z.ZodType, io: 'input' | 'output') => {
  const { $schema, ...resto } = z.toJSONSchema(x, { io });
  return resto;
};
const cita = (nombre: string) => ({ 'application/json': { schema: { $ref: `#/components/schemas/${nombre}` } } });
const mal = (description: string) => ({ description, content: cita('Error') });
const enRuta = [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }];

export function documento({ Consulta, NuevaReserva, Reserva, Dia }: Esquemas) {
  const consulta = (esquema: z.ZodType) => {
    const { properties = {}, required = [] } = de(esquema, 'input');
    return Object.entries(properties).map(([name, schema]) => (
      { name, in: 'query', required: required.includes(name), schema }));
  };
  const lista = (nombre: string) => ({ 'application/json': { schema: { type: 'array', items: { $ref: `#/components/schemas/${nombre}` } } } });
  return {
    openapi: '3.1.0',
    info: { title: 'API de reservas', version: '1.0.0' },
    security: [{ token: [] }],
    paths: {
      '/disponibilidad': { get: { summary: 'Mesas libres', security: [], parameters: consulta(Consulta), responses: { 200: { description: 'Las mesas donde caben', content: lista('Mesa') }, 400: mal('La consulta no vale') } } },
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
        Error: { type: 'object', properties: { error: { type: 'object', properties: { codigo: { type: 'string' }, mensaje: { type: 'string' } }, required: ['codigo', 'mensaje'] } }, required: ['error'] },
      },
    },
  };
}
