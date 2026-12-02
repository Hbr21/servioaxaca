require('dotenv').config();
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
  SELECT p.id, p.nombre, o.nombre AS oficio, p.zona, p.telefono, p.descripcion
  FROM profesionales.profesionales p
  JOIN profesionales.oficios o ON o.id = p.oficio_id`;

// Atrapa errores de funciones async para que no tumben el servidor
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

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
    filtros.push(`(p.nombre ILIKE $${valores.length} OR p.descripcion ILIKE $${valores.length})`);
  }

  const where = filtros.length ? `WHERE ${filtros.join(' AND ')}` : '';
  const { rows } = await pool.query(`${SELECT_BASE} ${where} ORDER BY p.id`, valores);
  res.json(rows);
}));

app.get('/profesionales/:id', ah(async (req, res) => {
  const { rows } = await pool.query(`${SELECT_BASE} WHERE p.id = $1`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Profesional no encontrado' });
  res.json(rows[0]);
}));

app.post('/profesionales', ah(async (req, res) => {
  const { nombre, oficio, zona, telefono, descripcion } = req.body || {};
  if (!nombre || !oficio || !zona) {
    return res.status(400).json({ error: 'nombre, oficio y zona son obligatorios' });
  }
  const oficioId = await idOficio(oficio);
  const { rows } = await pool.query(
    `INSERT INTO profesionales.profesionales (nombre, oficio_id, zona, telefono, descripcion)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [nombre, oficioId, zona, telefono || null, descripcion || null]
  );
  const creado = await pool.query(`${SELECT_BASE} WHERE p.id = $1`, [rows[0].id]);
  res.status(201).json(creado.rows[0]);
}));

app.put('/profesionales/:id', ah(async (req, res) => {
  const { nombre, oficio, zona, telefono, descripcion } = req.body || {};
  if (!nombre || !oficio || !zona) {
    return res.status(400).json({ error: 'nombre, oficio y zona son obligatorios' });
  }
  const oficioId = await idOficio(oficio);
  const r = await pool.query(
    `UPDATE profesionales.profesionales
     SET nombre = $1, oficio_id = $2, zona = $3, telefono = $4, descripcion = $5
     WHERE id = $6`,
    [nombre, oficioId, zona, telefono || null, descripcion || null, req.params.id]
  );
  if (!r.rowCount) return res.status(404).json({ error: 'Profesional no encontrado' });
  const { rows } = await pool.query(`${SELECT_BASE} WHERE p.id = $1`, [req.params.id]);
  res.json(rows[0]);
}));

app.delete('/profesionales/:id', ah(async (req, res) => {
  const r = await pool.query('DELETE FROM profesionales.profesionales WHERE id = $1', [req.params.id]);
  if (!r.rowCount) return res.status(404).json({ error: 'Profesional no encontrado' });
  res.status(204).end();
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