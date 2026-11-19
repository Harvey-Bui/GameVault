// One-command database setup: `npm run db:setup`
// 1. Creates the database (if it does not exist yet)
// 2. Runs database/schema.sql (drops + recreates all tables)
// 3. Runs database/seed.sql (sample data)
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const config = require('../config/env');

const SQL_DIR = path.join(__dirname, '..', '..', '..', 'database');

async function main() {
  // With a hosted DATABASE_URL the database already exists; otherwise create it locally.
  const connection = config.databaseUrl
    ? { connectionString: config.databaseUrl, ssl: { rejectUnauthorized: false } }
    : config.db;

  if (!config.databaseUrl) {
    // Connect to the default "postgres" database to create ours if needed.
    const admin = new Client({ ...config.db, database: 'postgres' });
    await admin.connect();
    const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [config.db.database]);
    if (!rowCount) {
      // Identifiers cannot be parameterized; the name comes from our own .env file.
      await admin.query(`CREATE DATABASE "${config.db.database.replace(/"/g, '')}"`);
      console.log(`✔ Created database "${config.db.database}"`);
    }
    await admin.end();
  }

  const client = new Client(connection);
  await client.connect();
  for (const file of ['schema.sql', 'seed.sql']) {
    const sql = fs.readFileSync(path.join(SQL_DIR, file), 'utf8');
    await client.query(sql);
    console.log(`✔ Ran ${file}`);
  }
  const { rows } = await client.query(
    `SELECT (SELECT COUNT(*) FROM games) AS games, (SELECT COUNT(*) FROM users) AS users,
            (SELECT COUNT(*) FROM orders) AS orders, (SELECT COUNT(*) FROM reviews) AS reviews`
  );
  console.log('✔ Database ready:', rows[0]);
  await client.end();
}

main().catch((err) => {
  console.error('✖ Database setup failed:', err.message);
  console.error('  Check DB_HOST / DB_PORT / DB_USER / DB_PASSWORD in backend/.env');
  process.exit(1);
});
