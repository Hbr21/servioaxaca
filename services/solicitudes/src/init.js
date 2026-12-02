const pool = require('./db');

async function iniciarBD() {
  await pool.query('CREATE SCHEMA IF NOT EXISTS solicitudes');

  await pool.query(`
    CREATE TABLE IF NOT EXISTS solicitudes.solicitudes (
      id SERIAL PRIMARY KEY,
      publicacion_id INTEGER NOT NULL,
      cliente_id INTEGER NOT NULL,
      cliente_nombre VARCHAR(120) NOT NULL,
      profesional_usuario_id INTEGER NOT NULL,
      profesional_nombre VARCHAR(120) NOT NULL,
      oficio VARCHAR(80) NOT NULL,
      mensaje TEXT,
      estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
      creado_en TIMESTAMP DEFAULT NOW()
    )`);
}

module.exports = iniciarBD;
