const pool = require('./db');

async function iniciarBD() {
  await pool.query('CREATE SCHEMA IF NOT EXISTS profesionales');

  await pool.query(`
    CREATE TABLE IF NOT EXISTS profesionales.oficios (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(80) UNIQUE NOT NULL
    )`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS profesionales.profesionales (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(120) NOT NULL,
      oficio_id INTEGER NOT NULL REFERENCES profesionales.oficios(id),
      zona VARCHAR(120) NOT NULL,
      telefono VARCHAR(30),
      descripcion TEXT,
      creado_en TIMESTAMP DEFAULT NOW()
    )`);

  await pool.query(
    'ALTER TABLE profesionales.profesionales ADD COLUMN IF NOT EXISTS usuario_id INTEGER'
  );

  await pool.query(`
    CREATE TABLE IF NOT EXISTS profesionales.resenas (
      id SERIAL PRIMARY KEY,
      profesional_usuario_id INTEGER NOT NULL,
      cliente_id INTEGER NOT NULL,
      cliente_nombre VARCHAR(120) NOT NULL,
      calificacion INTEGER NOT NULL CHECK (calificacion BETWEEN 1 AND 5),
      comentario TEXT,
      creado_en TIMESTAMP DEFAULT NOW()
    )`);

  for (const nombre of ['Plomería', 'Electricidad', 'Carpintería', 'Pintura']) {
    await pool.query(
      'INSERT INTO profesionales.oficios (nombre) VALUES ($1) ON CONFLICT (nombre) DO NOTHING',
      [nombre]
    );
  }

  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM profesionales.profesionales');
  if (rows[0].n === 0) {
    await pool.query(`
      INSERT INTO profesionales.profesionales (nombre, oficio_id, zona, telefono, descripcion)
      VALUES
        ('Carlos Ramírez', (SELECT id FROM profesionales.oficios WHERE nombre = 'Plomería'), 'Centro', '951 000 0001', 'Reparación de fugas y boilers.'),
        ('María López', (SELECT id FROM profesionales.oficios WHERE nombre = 'Electricidad'), 'Reforma', '951 000 0002', 'Instalaciones eléctricas residenciales.')
    `);
    console.log('Datos de ejemplo cargados');
  }
}

module.exports = iniciarBD;