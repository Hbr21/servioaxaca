require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const swaggerUi = require('swagger-ui-express');
const pool = require('./db');
const iniciarBD = require('./init');
const swaggerSpec = require('./swagger');

if (!process.env.JWT_SECRET) {
  console.error('Falta la variable JWT_SECRET');
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => res.redirect('/api-docs'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/health', (req, res) => res.json({ status: 'ok', servicio: 'auth' }));

// Atrapa errores de funciones async para que no tumben el servidor
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Middleware: exige un token válido en el header Authorization: Bearer <token>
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

app.post('/register', ah(async (req, res) => {
  const { nombre, email, password, rol } = req.body || {};
  if (!nombre || !email || !password) {
    return res.status(400).json({ error: 'nombre, email y password son obligatorios' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Correo inválido' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
  }
  const rolFinal = rol || 'cliente';
  if (!['cliente', 'profesional'].includes(rolFinal)) {
    return res.status(400).json({ error: 'rol debe ser cliente o profesional' });
  }

  const hash = await bcrypt.hash(password, 10);
  try {
    const { rows } = await pool.query(
      `INSERT INTO auth.usuarios (nombre, email, password_hash, rol)
       VALUES ($1, $2, $3, $4) RETURNING id, nombre, email, rol`,
      [nombre, email.toLowerCase(), hash, rolFinal]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'El correo ya está registrado' });
    throw err;
  }
}));

app.post('/login', ah(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'email y password son obligatorios' });
  }
  const { rows } = await pool.query('SELECT * FROM auth.usuarios WHERE email = $1', [email.toLowerCase()]);
  const usuario = rows[0];
  const valido = usuario && (await bcrypt.compare(password, usuario.password_hash));
  if (!valido) return res.status(401).json({ error: 'Credenciales inválidas' });

  const token = jwt.sign(
    { id: usuario.id, rol: usuario.rol, nombre: usuario.nombre },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );
  res.json({
    token,
    usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol },
  });
}));

app.get('/me', verificarToken, ah(async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, nombre, email, rol FROM auth.usuarios WHERE id = $1',
    [req.usuario.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json(rows[0]);
}));

app.put('/me', verificarToken, ah(async (req, res) => {
  const { nombre, email, password } = req.body || {};
  if (!nombre || !nombre.trim() || !email || !email.trim()) {
    return res.status(400).json({ error: 'nombre y email son obligatorios' });
  }
  const emailNorm = email.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(emailNorm)) {
    return res.status(400).json({ error: 'Correo inválido' });
  }
  if (password && password.length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
  }

  try {
    let rows;
    if (password) {
      const hash = await bcrypt.hash(password, 10);
      ({ rows } = await pool.query(
        `UPDATE auth.usuarios
         SET nombre = $1, email = $2, password_hash = $3
         WHERE id = $4
         RETURNING id, nombre, email, rol`,
        [nombre.trim(), emailNorm, hash, req.usuario.id]
      ));
    } else {
      ({ rows } = await pool.query(
        `UPDATE auth.usuarios
         SET nombre = $1, email = $2
         WHERE id = $3
         RETURNING id, nombre, email, rol`,
        [nombre.trim(), emailNorm, req.usuario.id]
      ));
    }

    if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });
    const usuario = rows[0];
    const token = jwt.sign(
      { id: usuario.id, rol: usuario.rol, nombre: usuario.nombre },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    );
    res.json({ token, usuario });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'El correo ya está en uso' });
    throw err;
  }
}));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

const PORT = process.env.PORT || 3002;

iniciarBD()
  .then(() => app.listen(PORT, () => console.log(`Auth escuchando en puerto ${PORT}`)))
  .catch((err) => {
    console.error('No se pudo iniciar la base de datos:', err.message);
    process.exit(1);
  });