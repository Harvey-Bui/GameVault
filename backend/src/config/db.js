// PostgreSQL connection pool + transaction helper.
const { Pool, types } = require('pg');
const config = require('./env');

// Return NUMERIC (money) columns as JS numbers instead of strings.
// Safe here because prices are small values with 2 decimal places.
types.setTypeParser(1700, (val) => (val === null ? null : parseFloat(val)));
// Return COUNT(*) (BIGINT) as numbers too.
types.setTypeParser(20, (val) => (val === null ? null : parseInt(val, 10)));
// Return DATE columns as plain 'YYYY-MM-DD' strings (avoids timezone shifts).
types.setTypeParser(1082, (val) => val);

// Hosted databases (Neon, Vercel Postgres…) give a single DATABASE_URL and need SSL.
// Serverless functions use a small pool because each instance is short-lived.
const pool = new Pool(
  config.databaseUrl
    ? { connectionString: config.databaseUrl, ssl: { rejectUnauthorized: false }, max: 3 }
    : config.db
);

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL error:', err.message);
});

/** Run a parameterized query on the pool. */
const query = (text, params) => pool.query(text, params);

/**
 * Run `fn(client)` inside a database transaction.
 * COMMIT if it resolves, ROLLBACK if it throws – so partial writes never persist.
 */
async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, withTransaction };
