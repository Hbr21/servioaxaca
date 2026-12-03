const profesional = {
  type: 'object',
  properties: {
    id: { type: 'integer', example: 1 },
    nombre: { type: 'string', example: 'Carlos Ramírez' },
    oficio: { type: 'string', example: 'Plomería' },
    zona: { type: 'string', example: 'Centro' },
    telefono: { type: 'string', example: '951 000 0001' },
    descripcion: { type: 'string', example: 'Reparación de fugas y boilers.' },
  },
};

const profesionalInput = {
  type: 'object',
  required: ['nombre', 'oficio', 'zona'],
  properties: {
    nombre: { type: 'string', example: 'Pedro Cruz' },
    oficio: { type: 'string', example: 'Herrería' },
    zona: { type: 'string', example: 'Centro' },
    telefono: { type: 'string', example: '951 000 0099' },
    descripcion: { type: 'string', example: 'Portones y barandales.' },
  },
};

const idParam = {
  in: 'path',
  name: 'id',
  required: true,
  schema: { type: 'integer' },
  description: 'Id del profesional',
};

const cuerpo = {
  required: true,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/ProfesionalInput' } } },
};

const respuestaProfesional = (descripcion) => ({
  description: descripcion,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Profesional' } } },
});

module.exports = {
  openapi: '3.0.0',
  info: {
    title: 'ServiOaxaca - Servicio de Profesionales',
    version: '1.0.0',
    description: 'API para publicar y buscar profesionales de oficios en Oaxaca.',
  },
  servers: [{ url: '/' }],
  components: {
    schemas: { Profesional: profesional, ProfesionalInput: profesionalInput },
        securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
  paths: {


        '/profesionales/mios': {
      get: {
        summary: 'Lista las publicaciones del usuario autenticado',
        tags: ['Profesionales'],
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Publicaciones del usuario' },
          401: { description: 'Token faltante o inválido' },
        },
      },
    },
    '/oficios': {
      get: {
        summary: 'Lista los oficios disponibles',
        tags: ['Oficios'],
        responses: { 200: { description: 'Lista de oficios' } },
      },
    },
    '/profesionales': {
      get: {
        summary: 'Busca profesionales por oficio, zona o texto',
        tags: ['Profesionales'],
        parameters: [
          { in: 'query', name: 'oficio', schema: { type: 'string' }, description: 'Ej. Plomería' },
          { in: 'query', name: 'zona', schema: { type: 'string' }, description: 'Zona o colonia' },
          { in: 'query', name: 'q', schema: { type: 'string' }, description: 'Texto en nombre o descripción' },
        ],
        responses: {
          200: {
            description: 'Lista de profesionales',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Profesional' } },
              },
            },
          },
        },
      },
      post: {
        summary: 'Publica un nuevo profesional',
        tags: ['Profesionales'],
        security: [{ bearerAuth: [] }],
        requestBody: cuerpo,
        responses: {
          201: respuestaProfesional('Profesional creado'),
          400: { description: 'Faltan datos obligatorios' },
          401: { description: 'Token faltante o inválido' },
          403: { description: 'No tienes permiso' }
        },
      },
    },
    '/profesionales/{id}': {
      get: {
        summary: 'Obtiene un profesional por id',
        tags: ['Profesionales'],
        parameters: [idParam],
        responses: {
          200: respuestaProfesional('Profesional encontrado'),
          404: { description: 'No existe' },
        },
      },
      put: {
        summary: 'Actualiza un profesional',
        tags: ['Profesionales'],
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        requestBody: cuerpo,
        responses: {
          200: respuestaProfesional('Profesional actualizado'),
          400: { description: 'Faltan datos obligatorios' },
          404: { description: 'No existe' },
          401: { description: 'Token faltante o inválido' },
          403: { description: 'No tienes permiso' }
        },
      },
      delete: {
        summary: 'Elimina un profesional',
        tags: ['Profesionales'],
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        responses: {
          204: { description: 'Eliminado' },
          404: { description: 'No existe' },
          401: { description: 'Token faltante o inválido' },
          403: { description: 'No tienes permiso' }
        },
      },
    },
    '/resenas/{usuarioId}': {
      get: {
        summary: 'Obtiene las reseñas y promedio de un profesional',
        tags: ['Reseñas'],
        parameters: [
          {
            in: 'path',
            name: 'usuarioId',
            required: true,
            schema: { type: 'integer' },
          },
        ],
        responses: {
          200: { description: 'Promedio, total y lista de reseñas' },
        },
      },
      post: {
        summary: 'Permite a un cliente dejar una reseña a un profesional',
        tags: ['Reseñas'],
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'usuarioId',
            required: true,
            schema: { type: 'integer' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['calificacion'],
                properties: {
                  calificacion: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
                  comentario: { type: 'string', example: 'Excelente trabajo y puntual.' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Reseña creada' },
          400: { description: 'Datos inválidos' },
          401: { description: 'Token faltante o inválido' },
          403: { description: 'Solo los clientes pueden dejar reseñas' },
        },
      },
    },
  },
};