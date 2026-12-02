const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  keepAlive: true,
  idleTimeoutMillis: 10000,
  max: 5,
});

pool.on('error', (err) => console.error('Error en conexión inactiva de la BD:', err.message));

module.exports = pool;
