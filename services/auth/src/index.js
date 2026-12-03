require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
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
app.use(express.json({ limit: '10mb' }));

app.get('/', (req, res) => res.redirect('/api-docs'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/health', (req, res) => res.json({ status: 'ok', servicio: 'auth' }));

const CAMPOS_USUARIO =
  'id, nombre, email, rol, telefono, oficio, zona, descripcion, fotos, creado_en';
const CAMPOS_PUBLICOS =
  'id, nombre, rol, telefono, oficio, zona, descripcion, fotos, creado_en';

// Atrapa errores de funciones async para que no tumben el servidor
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.param('id', (req, res, next, id) =>
  Number.isInteger(Number(id)) ? next() : res.status(400).json({ error: 'id inválido' })
);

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

function normalizarUsuario(u) {
  return {
    ...u,
    fotos: Array.isArray(u.fotos) ? u.fotos : [],
  };
}

app.post('/register', ah(async (req, res) => {
  const { nombre, email, password, rol, telefono, oficio } = req.body || {};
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
      `INSERT INTO auth.usuarios (nombre, email, password_hash, rol, telefono, oficio)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${CAMPOS_USUARIO}`,
      [
        nombre.trim(),
        email.trim().toLowerCase(),
        hash,
        rolFinal,
        telefono?.trim() || null,
        rolFinal === 'profesional' ? oficio?.trim() || null : null,
      ]
    );
    res.status(201).json(normalizarUsuario(rows[0]));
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
  const { rows } = await pool.query('SELECT * FROM auth.usuarios WHERE email = $1', [
    email.trim().toLowerCase(),
  ]);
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
    usuario: normalizarUsuario({
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
      telefono: usuario.telefono,
      oficio: usuario.oficio,
      zona: usuario.zona,
      descripcion: usuario.descripcion,
      fotos: usuario.fotos,
      creado_en: usuario.creado_en,
    }),
  });
}));

app.get('/me', verificarToken, ah(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${CAMPOS_USUARIO} FROM auth.usuarios WHERE id = $1`,
    [req.usuario.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json(normalizarUsuario(rows[0]));
}));

app.put('/me', verificarToken, ah(async (req, res) => {
  const { nombre, email, password, telefono, oficio, zona, descripcion, fotos } = req.body || {};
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

  let fotosLimpias;
  if (Array.isArray(fotos)) {
    fotosLimpias = fotos
      .filter((f) => typeof f === 'string' && f.trim().length > 0)
      .slice(0, 6);
  }

  try {
    const actualRes = await pool.query('SELECT rol, fotos FROM auth.usuarios WHERE id = $1', [
      req.usuario.id,
    ]);
    if (!actualRes.rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });

    const esProfesional = actualRes.rows[0].rol === 'profesional';
    const fotosFinal =
      fotosLimpias !== undefined
        ? JSON.stringify(esProfesional ? fotosLimpias : [])
        : JSON.stringify(actualRes.rows[0].fotos || []);

    const params = [
      nombre.trim(),
      emailNorm,
      telefono?.trim() || null,
      esProfesional ? oficio?.trim() || null : null,
      esProfesional ? zona?.trim() || null : null,
      esProfesional ? descripcion?.trim() || null : null,
      fotosFinal,
    ];

    let rows;
    if (password) {
      const hash = await bcrypt.hash(password, 10);
      ({ rows } = await pool.query(
        `UPDATE auth.usuarios
         SET nombre = $1,
             email = $2,
             telefono = $3,
             oficio = $4,
             zona = $5,
             descripcion = $6,
             fotos = $7::jsonb,
             password_hash = $8
         WHERE id = $9
         RETURNING ${CAMPOS_USUARIO}`,
        [...params, hash, req.usuario.id]
      ));
    } else {
      ({ rows } = await pool.query(
        `UPDATE auth.usuarios
         SET nombre = $1,
             email = $2,
             telefono = $3,
             oficio = $4,
             zona = $5,
             descripcion = $6,
             fotos = $7::jsonb
         WHERE id = $8
         RETURNING ${CAMPOS_USUARIO}`,
        [...params, req.usuario.id]
      ));
    }

    const usuario = normalizarUsuario(rows[0]);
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

app.get('/usuarios/:id', ah(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${CAMPOS_PUBLICOS} FROM auth.usuarios WHERE id = $1`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json(normalizarUsuario(rows[0]));
}));

async function enviarCodigoPorCorreo(destino, nombre, codigo) {
  const asunto = 'Código de recuperación - ServiOaxaca';
  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:auto">
      <h2>Recuperación de contraseña</h2>
      <p>Hola <strong>${nombre}</strong>,</p>
      <p>Tu código de verificación de 5 dígitos es:</p>
      <div style="font-size:28px;font-weight:700;letter-spacing:6px;padding:12px 18px;background:#f0fdfa;color:#0f766e;border-radius:8px;display:inline-block">
        ${codigo}
      </div>
      <p style="color:#64748b;font-size:13px">Este código expira en 15 minutos.</p>
    </div>`;

  if (process.env.RESEND_API_KEY) {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'ServiOaxaca <onboarding@resend.dev>',
        to: [destino],
        subject: asunto,
        html,
      }),
    });
    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`Resend error: ${txt}`);
    }
    return { enviadoPorCorreo: true };
  }

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || `"ServiOaxaca" <${process.env.SMTP_USER}>`,
      to: destino,
      subject: asunto,
      text: `Hola ${nombre}, tu código de 5 dígitos para recuperar tu contraseña es: ${codigo} (expira en 15 minutos).`,
      html,
    });
    return { enviadoPorCorreo: true };
  }

  console.log(`[Recuperación ServiOaxaca] Código para ${destino}: ${codigo}`);
  return { enviadoPorCorreo: false };
}

app.post('/forgot-password', ah(async (req, res) => {
  const { email } = req.body || {};
  if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    return res.status(400).json({ error: 'Ingresa un correo válido' });
  }
  const emailNorm = email.trim().toLowerCase();
  const { rows } = await pool.query(
    'SELECT id, nombre, email FROM auth.usuarios WHERE email = $1',
    [emailNorm]
  );
  if (!rows.length) {
    return res.status(404).json({ error: 'No existe ninguna cuenta con ese correo' });
  }

  const usuario = rows[0];
  const codigo = String(Math.floor(10000 + Math.random() * 90000));

  await pool.query(
    'UPDATE auth.codigos_recuperacion SET usado = TRUE WHERE usuario_id = $1 AND usado = FALSE',
    [usuario.id]
  );
  await pool.query(
    `INSERT INTO auth.codigos_recuperacion (usuario_id, codigo, expira_en)
     VALUES ($1, $2, NOW() + INTERVAL '15 minutes')`,
    [usuario.id, codigo]
  );

  let envio;
  try {
    envio = await enviarCodigoPorCorreo(usuario.email, usuario.nombre, codigo);
  } catch (err) {
    console.error('Error enviando correo de recuperación:', err.message);
    return res.status(502).json({ error: 'No se pudo enviar el correo con el código' });
  }

  const respuesta = {
    ok: true,
    enviadoPorCorreo: envio.enviadoPorCorreo,
    mensaje: envio.enviadoPorCorreo
      ? 'Enviamos un código de 5 dígitos a tu correo.'
      : 'Código de 5 dígitos generado (modo prueba sin servidor de correo configurado).',
  };
  if (!envio.enviadoPorCorreo) {
    respuesta.codigoDemo = codigo;
  }
  res.json(respuesta);
}));

app.post('/verify-reset-code', ah(async (req, res) => {
  const { email, codigo } = req.body || {};
  const emailNorm = String(email || '').trim().toLowerCase();
  const cod = String(codigo || '').trim();
  if (!emailNorm || !/^\d{5}$/.test(cod)) {
    return res.status(400).json({ error: 'Ingresa el correo y un código válido de 5 dígitos' });
  }

  const { rows } = await pool.query(
    `SELECT c.id
     FROM auth.codigos_recuperacion c
     JOIN auth.usuarios u ON u.id = c.usuario_id
     WHERE u.email = $1
       AND c.codigo = $2
       AND c.usado = FALSE
       AND c.expira_en > NOW()
     ORDER BY c.id DESC
     LIMIT 1`,
    [emailNorm, cod]
  );

  if (!rows.length) {
    return res.status(400).json({ error: 'Código incorrecto o expirado' });
  }
  res.json({ ok: true });
}));

app.post('/reset-password', ah(async (req, res) => {
  const { email, codigo, password } = req.body || {};
  const emailNorm = String(email || '').trim().toLowerCase();
  const cod = String(codigo || '').trim();

  if (!emailNorm || !/^\d{5}$/.test(cod)) {
    return res.status(400).json({ error: 'Código de 5 dígitos inválido' });
  }
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
  }

  const { rows } = await pool.query(
    `SELECT c.id AS codigo_id, u.id AS usuario_id
     FROM auth.codigos_recuperacion c
     JOIN auth.usuarios u ON u.id = c.usuario_id
     WHERE u.email = $1
       AND c.codigo = $2
       AND c.usado = FALSE
       AND c.expira_en > NOW()
     ORDER BY c.id DESC
     LIMIT 1`,
    [emailNorm, cod]
  );

  if (!rows.length) {
    return res.status(400).json({ error: 'Código incorrecto o expirado' });
  }

  const hash = await bcrypt.hash(password, 10);
  await pool.query('UPDATE auth.usuarios SET password_hash = $1 WHERE id = $2', [
    hash,
    rows[0].usuario_id,
  ]);
  await pool.query('UPDATE auth.codigos_recuperacion SET usado = TRUE WHERE id = $1', [
    rows[0].codigo_id,
  ]);

  res.json({ ok: true, mensaje: 'Contraseña actualizada correctamente' });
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
