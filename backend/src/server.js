// Entry point: verify the database connection, then start listening.
const config = require('./config/env');
const app = require('./app');
const { pool } = require('./config/db');

async function start() {
  try {
    const { rows } = await pool.query('SELECT current_database() AS db, version() AS version');
    console.log(`✔ Connected to PostgreSQL database "${rows[0].db}"`);
  } catch (err) {
    console.error('✖ Could not connect to PostgreSQL:', err.message);
    console.error('  Check the DB_* settings in backend/.env and that PostgreSQL is running.');
    process.exit(1);
  }
  app.listen(config.port, () => {
    console.log(`✔ GameVault API running at http://localhost:${config.port}/api`);
  });
}

start();
