// config/db.js
// ─────────────────────────────────────────────────────────────
// MySQL connection pool using mysql2/promise
// Uses Railway environment variables
// ─────────────────────────────────────────────────────────────

'use strict';

const mysql = require('mysql2/promise');

let pool = null;

/**
 * Returns the singleton connection pool.
 * Creates it on first call.
 */
function getPool() {
  if (pool) return pool;

  pool = mysql.createPool({
    host:               process.env.DB_HOST,
    port:               parseInt(process.env.DB_PORT || '3306', 10),
    user:               process.env.DB_USER,
    password:           process.env.DB_PASSWORD,
    database:           process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit:    10,
    queueLimit:         0,
    enableKeepAlive:    true,
    keepAliveInitialDelay: 0,
    // Railway MySQL requires SSL in production
    ssl: process.env.NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : undefined,
  });

  return pool;
}

/**
 * Test the connection on startup.
 */
async function testConnection() {
  try {
    const db = getPool();
    const [rows] = await db.query('SELECT 1 AS ok');
    if (rows[0].ok === 1) {
      console.log('✅  MySQL connected successfully');
    }
  } catch (err) {
    console.error('❌  MySQL connection failed:', err.message);
    console.error('    Check your .env DB_* variables and Railway MySQL status.');
    process.exit(1);
  }
}

module.exports = { getPool, testConnection };
