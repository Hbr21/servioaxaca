module.exports = {
  openapi: '3.0.0',
  info: {
    title: 'ServiOaxaca - Servicio de Solicitudes',
    version: '1.0.0',
    description: 'API para enviar, consultar y gestionar solicitudes de servicio entre clientes y profesionales.',
  },
  servers: [{ url: '/' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      CrearSolicitud: {
        type: 'object',
        required: ['publicacion_id'],
        properties: {
          publicacion_id: { type: 'integer', example: 1 },
          mensaje: { type: 'string', example: 'Tengo una fuga en el lavabo.' },
        },
      },
      ActualizarEstado: {
        type: 'object',
        required: ['estado'],
        properties: {
          estado: {
            type: 'string',
            enum: ['aceptada', 'rechazada', 'completada'],
            example: 'aceptada',
          },
        },
      },
    },
  },
  paths: {
    '/solicitudes': {
      post: {
        summary: 'Crea una nueva solicitud de servicio',
        tags: ['Solicitudes'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CrearSolicitud' } } },
        },
        responses: {
          201: { description: 'Solicitud creada' },
          400: { description: 'Datos inválidos' },
          401: { description: 'Token faltante o inválido' },
          404: { description: 'Publicación no encontrada' },
        },
      },
    },
    '/solicitudes/enviadas': {
      get: {
        summary: 'Lista las solicitudes enviadas por el cliente autenticado',
        tags: ['Solicitudes'],
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Lista de solicitudes enviadas' },
          401: { description: 'Token faltante o inválido' },
        },
      },
    },
    '/solicitudes/recibidas': {
      get: {
        summary: 'Lista las solicitudes recibidas por el profesional autenticado',
        tags: ['Solicitudes'],
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Lista de solicitudes recibidas' },
          401: { description: 'Token faltante o inválido' },
        },
      },
    },
    '/solicitudes/{id}/estado': {
      patch: {
        summary: 'Actualiza el estado de una solicitud recibida',
        tags: ['Solicitudes'],
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'Id de la solicitud',
          },
        ],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ActualizarEstado' } } },
        },
        responses: {
          200: { description: 'Solicitud actualizada' },
          400: { description: 'Transición o estado inválido' },
          401: { description: 'Token faltante o inválido' },
          403: { description: 'No tienes permiso' },
          404: { description: 'Solicitud no encontrada' },
        },
      },
    },
    '/clientes': {
      get: {
        summary: 'Lista los clientes del profesional autenticado',
        tags: ['Clientes'],
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Lista de clientes' },
          401: { description: 'Token faltante o inválido' },
        },
      },
    },
  },
};
