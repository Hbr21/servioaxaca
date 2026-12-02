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
}

module.exports = iniciarBD;