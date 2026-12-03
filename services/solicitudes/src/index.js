require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const swaggerUi = require('swagger-ui-express');
const pool = require('./db');
const iniciarBD = require('./init');
const swaggerSpec = require('./swagger');

if (!process.env.JWT_SECRET) {
  console.error('Falta la variable JWT_SECRET');
  process.exit(1);
}

const PROFESIONALES_URL = (process.env.PROFESIONALES_URL || 'http://localhost:3001')
  .trim()
  .replace(/\/+$/, '');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => res.redirect('/api-docs'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/health', (req, res) => res.json({ status: 'ok', servicio: 'solicitudes' }));

const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function verificarToken(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token requerido' });
  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

app.param('id', (req, res, next, id) =>
  Number.isInteger(Number(id)) ? next() : res.status(400).json({ error: 'id inválido' })
);

async function buscarPublicacion(pubId) {
  try {
    const resp = await fetch(`${PROFESIONALES_URL}/profesionales/${pubId}`, {
      signal: AbortSignal.timeout(6000),
    });
    if (resp.status === 404) return { notFound: true };
    if (resp.ok) return { pub: await resp.json() };
  } catch (err) {
    console.warn('Fallback a BD compartida para publicación:', err.message);
  }

  try {
    const { rows } = await pool.query(
      `SELECT p.id, p.nombre, o.nombre AS oficio, p.usuario_id
       FROM profesionales.profesionales p
       JOIN profesionales.oficios o ON o.id = p.oficio_id
       WHERE p.id = $1`,
      [pubId]
    );
    if (!rows.length) return { notFound: true };
    return { pub: rows[0] };
  } catch (err) {
    console.error('Error consultando publicación en BD:', err.message);
    return { error: true };
  }
}

app.post('/solicitudes', verificarToken, ah(async (req, res) => {
  const { publicacion_id, profesional_usuario_id, profesional_nombre, oficio, mensaje } = req.body || {};
  const pubId = Number(publicacion_id);

  let profUsuarioId;
  let profNombre;
  let profOficio;
  let finalPubId = 0;

  if (Number.isInteger(pubId) && pubId > 0) {
    const resultado = await buscarPublicacion(pubId);
    if (resultado.notFound) {
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }
    if (resultado.pub) {
      const pub = resultado.pub;
      if (!pub.usuario_id) {
        return res.status(400).json({ error: 'Esta publicación de ejemplo no tiene un profesional asociado' });
      }
      finalPubId = pubId;
      profUsuarioId = Number(pub.usuario_id);
      profNombre = pub.nombre;
      profOficio = pub.oficio;
    } else if (Number(profesional_usuario_id) > 0 && profesional_nombre && oficio) {
      finalPubId = pubId;
      profUsuarioId = Number(profesional_usuario_id);
      profNombre = String(profesional_nombre).trim();
      profOficio = String(oficio).trim();
    } else {
      return res.status(502).json({ error: 'No se pudo consultar el servicio de profesionales' });
    }
  } else {
    const profId = Number(profesional_usuario_id);
    if (!Number.isInteger(profId) || profId <= 0 || !profesional_nombre || !oficio) {
      return res.status(400).json({ error: 'publicacion_id es obligatorio y debe ser un número válido' });
    }
    profUsuarioId = profId;
    profNombre = String(profesional_nombre).trim();
    profOficio = String(oficio).trim();
  }

  if (profUsuarioId === Number(req.usuario.id)) {
    return res.status(400).json({ error: 'No puedes solicitar tu propio servicio' });
  }

  const texto = typeof mensaje === 'string' && mensaje.trim() ? mensaje.trim() : null;
  const { rows } = await pool.query(
    `INSERT INTO solicitudes.solicitudes
       (publicacion_id, cliente_id, cliente_nombre, profesional_usuario_id, profesional_nombre, oficio, mensaje)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      finalPubId,
      Number(req.usuario.id),
      req.usuario.nombre || 'Cliente',
      profUsuarioId,
      profNombre,
      profOficio,
      texto,
    ]
  );

  res.status(201).json(rows[0]);
}));

app.get('/solicitudes/enviadas', verificarToken, ah(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT * FROM solicitudes.solicitudes
     WHERE cliente_id = $1
     ORDER BY creado_en DESC, id DESC`,
    [Number(req.usuario.id)]
  );
  res.json(rows);
}));

app.get('/solicitudes/recibidas', verificarToken, ah(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT * FROM solicitudes.solicitudes
     WHERE profesional_usuario_id = $1
     ORDER BY creado_en DESC, id DESC`,
    [Number(req.usuario.id)]
  );
  res.json(rows);
}));

const TRANSICIONES = {
  pendiente: ['aceptada', 'rechazada'],
  aceptada: ['completada'],
};

app.patch('/solicitudes/:id/estado', verificarToken, ah(async (req, res) => {
  const { estado } = req.body || {};
  const { rows } = await pool.query(
    'SELECT * FROM solicitudes.solicitudes WHERE id = $1',
    [req.params.id]
  );
  if (!rows.length) {
    return res.status(404).json({ error: 'Solicitud no encontrada' });
  }

  const solicitud = rows[0];
  if (solicitud.profesional_usuario_id !== req.usuario.id) {
    return res.status(403).json({ error: 'Solo el profesional asignado puede actualizar esta solicitud' });
  }

  const permitidos = TRANSICIONES[solicitud.estado] || [];
  if (!permitidos.includes(estado)) {
    return res.status(400).json({
      error: `No se puede cambiar de "${solicitud.estado}" a "${estado}"`,
    });
  }

  const actualizada = await pool.query(
    'UPDATE solicitudes.solicitudes SET estado = $1 WHERE id = $2 RETURNING *',
    [estado, req.params.id]
  );
  res.json(actualizada.rows[0]);
}));

app.get('/clientes', verificarToken, ah(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT cliente_id,
            cliente_nombre,
            COUNT(*)::int AS trabajos,
            MAX(creado_en) AS ultima_solicitud
     FROM solicitudes.solicitudes
     WHERE profesional_usuario_id = $1
       AND estado IN ('aceptada', 'completada')
     GROUP BY cliente_id, cliente_nombre
     ORDER BY ultima_solicitud DESC`,
    [req.usuario.id]
  );
  res.json(rows);
}));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

const PORT = process.env.PORT || 3003;

iniciarBD()
  .then(() => app.listen(PORT, () => console.log(`Solicitudes escuchando en puerto ${PORT}`)))
  .catch((err) => {
    console.error('No se pudo iniciar la base de datos:', err.message);
    process.exit(1);
  });
