require('dotenv').config();
const jwt = require('jsonwebtoken');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');
const express = require('express');
const cors = require('cors');
const pool = require('./db');
const iniciarBD = require('./init');

const app = express();
app.use(cors());
app.use(express.json());
app.get('/', (req, res) => res.redirect('/api-docs'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', servicio: 'profesionales' });
});

app.get('/db-test', async (req, res) => {
  try {
    const r = await pool.query('SELECT NOW()');
    res.json(r.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const SELECT_BASE = `
  SELECT p.id, p.nombre, o.nombre AS oficio, p.zona, p.telefono, p.descripcion, p.usuario_id,
         COALESCE((SELECT ROUND(AVG(r.calificacion)::numeric, 1) FROM profesionales.resenas r WHERE r.profesional_usuario_id = p.usuario_id), 0)::float AS promedio_calificacion,
         COALESCE((SELECT COUNT(*) FROM profesionales.resenas r WHERE r.profesional_usuario_id = p.usuario_id), 0)::int AS total_resenas
  FROM profesionales.profesionales p
  JOIN profesionales.oficios o ON o.id = p.oficio_id`;

// Atrapa errores de funciones async para que no tumben el servidor
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Exige un token válido: Authorization: Bearer <token>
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

// Solo usuarios con rol "profesional" pueden publicar
function soloProfesional(req, res, next) {
  if (req.usuario.rol !== 'profesional') {
    return res.status(403).json({ error: 'Solo los profesionales pueden publicar' });
  }
  next();
}

// Busca el oficio por nombre y lo crea si no existe
async function idOficio(nombre) {
  await pool.query(
    'INSERT INTO profesionales.oficios (nombre) VALUES ($1) ON CONFLICT (nombre) DO NOTHING',
    [nombre.trim()]
  );
  const { rows } = await pool.query(
    'SELECT id FROM profesionales.oficios WHERE nombre = $1',
    [nombre.trim()]
  );
  return rows[0].id;
}

// Valida que :id sea un número en todas las rutas que lo usan
app.param('id', (req, res, next, id) =>
  Number.isInteger(Number(id)) ? next() : res.status(400).json({ error: 'id inválido' })
);

app.get('/oficios', ah(async (req, res) => {
  const { rows } = await pool.query('SELECT id, nombre FROM profesionales.oficios ORDER BY nombre');
  res.json(rows);
}));

// Búsqueda: /profesionales?oficio=Plomería&zona=centro&q=fugas
app.get('/profesionales', ah(async (req, res) => {
  const { oficio, zona, q } = req.query;
  const filtros = [];
  const valores = [];

  if (oficio) { valores.push(oficio); filtros.push(`o.nombre ILIKE $${valores.length}`); }
  if (zona) { valores.push(`%${zona}%`); filtros.push(`p.zona ILIKE $${valores.length}`); }
    if (q) {
    valores.push(`%${q}%`);
    filtros.push(
      `(p.nombre ILIKE $${valores.length} OR p.descripcion ILIKE $${valores.length}
        OR o.nombre ILIKE $${valores.length} OR p.zona ILIKE $${valores.length})`
    );
  }

  const where = filtros.length ? `WHERE ${filtros.join(' AND ')}` : '';
  const { rows } = await pool.query(`${SELECT_BASE} ${where} ORDER BY p.id`, valores);
  res.json(rows);
}));

app.get('/profesionales/mios', verificarToken, ah(async (req, res) => {
  const { rows } = await pool.query(
    `${SELECT_BASE} WHERE p.usuario_id = $1 ORDER BY p.id`,
    [req.usuario.id]
  );
  res.json(rows);
}));

app.get('/profesionales/:id', ah(async (req, res) => {
  const { rows } = await pool.query(`${SELECT_BASE} WHERE p.id = $1`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Profesional no encontrado' });
  res.json(rows[0]);
}));

app.post('/profesionales', verificarToken, soloProfesional, ah(async (req, res) => {
  const { nombre, oficio, zona, telefono, descripcion } = req.body || {};
  if (!nombre || !oficio || !zona) {
    return res.status(400).json({ error: 'nombre, oficio y zona son obligatorios' });
  }
  const oficioId = await idOficio(oficio);
  const { rows } = await pool.query(
    `INSERT INTO profesionales.profesionales (nombre, oficio_id, zona, telefono, descripcion, usuario_id)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [nombre, oficioId, zona, telefono || null, descripcion || null, req.usuario.id]
  );
  const creado = await pool.query(`${SELECT_BASE} WHERE p.id = $1`, [rows[0].id]);
  res.status(201).json(creado.rows[0]);
}));

app.put('/profesionales/:id', verificarToken, ah(async (req, res) => {
  const existente = await pool.query(
    'SELECT usuario_id FROM profesionales.profesionales WHERE id = $1',
    [req.params.id]
  );
  if (!existente.rows.length) return res.status(404).json({ error: 'Profesional no encontrado' });
  if (existente.rows[0].usuario_id !== req.usuario.id) {
    return res.status(403).json({ error: 'Solo puedes modificar tus propias publicaciones' });
  }

  const { nombre, oficio, zona, telefono, descripcion } = req.body || {};
  if (!nombre || !oficio || !zona) {
    return res.status(400).json({ error: 'nombre, oficio y zona son obligatorios' });
  }
  const oficioId = await idOficio(oficio);
  await pool.query(
    `UPDATE profesionales.profesionales
     SET nombre = $1, oficio_id = $2, zona = $3, telefono = $4, descripcion = $5
     WHERE id = $6`,
    [nombre, oficioId, zona, telefono || null, descripcion || null, req.params.id]
  );
  const { rows } = await pool.query(`${SELECT_BASE} WHERE p.id = $1`, [req.params.id]);
  res.json(rows[0]);
}));

app.delete('/profesionales/:id', verificarToken, ah(async (req, res) => {
  const existente = await pool.query(
    'SELECT usuario_id FROM profesionales.profesionales WHERE id = $1',
    [req.params.id]
  );
  if (!existente.rows.length) return res.status(404).json({ error: 'Profesional no encontrado' });
  if (existente.rows[0].usuario_id !== req.usuario.id) {
    return res.status(403).json({ error: 'Solo puedes eliminar tus propias publicaciones' });
  }
  await pool.query('DELETE FROM profesionales.profesionales WHERE id = $1', [req.params.id]);
  res.status(204).end();
}));

app.get('/resenas/:usuarioId', ah(async (req, res) => {
  const usuarioId = Number(req.params.usuarioId);
  if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
    return res.status(400).json({ error: 'usuarioId inválido' });
  }
  const { rows } = await pool.query(
    `SELECT id, profesional_usuario_id, cliente_id, cliente_nombre, calificacion, comentario, creado_en
     FROM profesionales.resenas
     WHERE profesional_usuario_id = $1
     ORDER BY creado_en DESC, id DESC`,
    [usuarioId]
  );
  const total = rows.length;
  const promedio = total
    ? Number((rows.reduce((acc, r) => acc + r.calificacion, 0) / total).toFixed(1))
    : 0;
  res.json({ promedio, total, resenas: rows });
}));

app.post('/resenas/:usuarioId', verificarToken, ah(async (req, res) => {
  const usuarioId = Number(req.params.usuarioId);
  if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
    return res.status(400).json({ error: 'usuarioId inválido' });
  }
  if (req.usuario.rol !== 'cliente') {
    return res.status(403).json({ error: 'Solo los clientes pueden dejar reseñas' });
  }
  if (Number(req.usuario.id) === usuarioId) {
    return res.status(400).json({ error: 'No puedes dejarte una reseña a ti mismo' });
  }

  const { calificacion, comentario } = req.body || {};
  const nota = Number(calificacion);
  if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
    return res.status(400).json({ error: 'La calificación debe ser un número del 1 al 5' });
  }

  const texto = typeof comentario === 'string' && comentario.trim() ? comentario.trim() : null;
  const { rows } = await pool.query(
    `INSERT INTO profesionales.resenas
       (profesional_usuario_id, cliente_id, cliente_nombre, calificacion, comentario)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, profesional_usuario_id, cliente_id, cliente_nombre, calificacion, comentario, creado_en`,
    [usuarioId, req.usuario.id, req.usuario.nombre || 'Cliente', nota, texto]
  );
  res.status(201).json(rows[0]);
}));

// Manejo de errores: debe ir después de todas las rutas
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

const PORT = process.env.PORT || 3001;

iniciarBD()
  .then(() => app.listen(PORT, () => console.log(`Profesionales escuchando en puerto ${PORT}`)))
  .catch((err) => {
    console.error('No se pudo iniciar la base de datos:', err.message);
    process.exit(1);
  });