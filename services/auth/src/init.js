const pool = require('./db');

async function iniciarBD() {
  await pool.query('CREATE SCHEMA IF NOT EXISTS auth');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS auth.usuarios (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(120) NOT NULL,
      email VARCHAR(160) UNIQUE NOT NULL,
      password_hash VARCHAR(100) NOT NULL,
      rol VARCHAR(20) NOT NULL DEFAULT 'cliente',
      creado_en TIMESTAMP DEFAULT NOW()
    )`);

  await pool.query('ALTER TABLE auth.usuarios ADD COLUMN IF NOT EXISTS telefono VARCHAR(30)');
  await pool.query('ALTER TABLE auth.usuarios ADD COLUMN IF NOT EXISTS oficio VARCHAR(80)');
  await pool.query('ALTER TABLE auth.usuarios ADD COLUMN IF NOT EXISTS zona VARCHAR(120)');
  await pool.query('ALTER TABLE auth.usuarios ADD COLUMN IF NOT EXISTS descripcion TEXT');
  await pool.query(
    "ALTER TABLE auth.usuarios ADD COLUMN IF NOT EXISTS fotos JSONB NOT NULL DEFAULT '[]'::jsonb"
  );

  await pool.query(`
    CREATE TABLE IF NOT EXISTS auth.codigos_recuperacion (
      id SERIAL PRIMARY KEY,
      usuario_id INTEGER NOT NULL REFERENCES auth.usuarios(id) ON DELETE CASCADE,
      codigo VARCHAR(5) NOT NULL,
      expira_en TIMESTAMP NOT NULL,
      usado BOOLEAN NOT NULL DEFAULT FALSE,
      creado_en TIMESTAMP DEFAULT NOW()
    )`);
}

module.exports = iniciarBD;
