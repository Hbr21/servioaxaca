module.exports = {
  openapi: '3.0.0',
  info: {
    title: 'ServiOaxaca - Servicio de Autenticación',
    version: '1.0.0',
    description: 'Registro, login con JWT y datos del usuario autenticado.',
  },
  servers: [{ url: '/' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Registro: {
        type: 'object',
        required: ['nombre', 'email', 'password'],
        properties: {
          nombre: { type: 'string', example: 'Pedro Cruz' },
          email: { type: 'string', example: 'pedro@correo.com' },
          password: { type: 'string', example: 'secreto123' },
          rol: { type: 'string', enum: ['cliente', 'profesional'], example: 'profesional' },
        },
      },
      Login: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', example: 'pedro@correo.com' },
          password: { type: 'string', example: 'secreto123' },
        },
      },
      ActualizarPerfil: {
        type: 'object',
        required: ['nombre', 'email'],
        properties: {
          nombre: { type: 'string', example: 'Pedro Cruz' },
          email: { type: 'string', example: 'pedro@correo.com' },
          password: { type: 'string', example: 'nuevaClave123' },
          telefono: { type: 'string', example: '951 000 0000' },
          oficio: { type: 'string', example: 'Plomería' },
          zona: { type: 'string', example: 'Centro' },
          descripcion: { type: 'string', example: 'Servicios de plomería residencial.' },
          fotos: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
  paths: {
    '/register': {
      post: {
        summary: 'Registra un usuario nuevo',
        tags: ['Autenticación'],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Registro' } } },
        },
        responses: {
          201: { description: 'Usuario creado' },
          400: { description: 'Datos inválidos' },
          409: { description: 'El correo ya está registrado' },
        },
      },
    },
    '/login': {
      post: {
        summary: 'Inicia sesión y devuelve un token JWT',
        tags: ['Autenticación'],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Login' } } },
        },
        responses: {
          200: { description: 'Token y datos del usuario' },
          401: { description: 'Credenciales inválidas' },
        },
      },
    },
    '/me': {
      get: {
        summary: 'Datos del usuario autenticado',
        tags: ['Autenticación'],
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Usuario' },
          401: { description: 'Token faltante o inválido' },
        },
      },
      put: {
        summary: 'Actualiza el perfil del usuario autenticado',
        tags: ['Autenticación'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ActualizarPerfil' } } },
        },
        responses: {
          200: { description: 'Perfil actualizado y nuevo token JWT' },
          400: { description: 'Datos inválidos' },
          401: { description: 'Token faltante o inválido' },
          409: { description: 'El correo ya está en uso' },
        },
      },
    },
    '/usuarios/{id}': {
      get: {
        summary: 'Perfil público de un usuario',
        tags: ['Autenticación'],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
          },
        ],
        responses: {
          200: { description: 'Perfil público del usuario' },
          404: { description: 'Usuario no encontrado' },
        },
      },
    },
    '/forgot-password': {
      post: {
        summary: 'Envía un código de 5 dígitos al correo para recuperar la contraseña',
        tags: ['Autenticación'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email'],
                properties: { email: { type: 'string', example: 'pedro@correo.com' } },
              },
            },
          },
        },
        responses: {
          200: { description: 'Código generado/enviado' },
          404: { description: 'Correo no registrado' },
        },
      },
    },
    '/verify-reset-code': {
      post: {
        summary: 'Verifica el código de 5 dígitos',
        tags: ['Autenticación'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'codigo'],
                properties: {
                  email: { type: 'string', example: 'pedro@correo.com' },
                  codigo: { type: 'string', example: '48291' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Código válido' },
          400: { description: 'Código incorrecto o expirado' },
        },
      },
    },
    '/reset-password': {
      post: {
        summary: 'Cambia la contraseña usando el código de 5 dígitos',
        tags: ['Autenticación'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'codigo', 'password'],
                properties: {
                  email: { type: 'string', example: 'pedro@correo.com' },
                  codigo: { type: 'string', example: '48291' },
                  password: { type: 'string', example: 'nuevaClave123' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Contraseña actualizada' },
          400: { description: 'Datos o código inválido' },
        },
      },
    },
  },
};