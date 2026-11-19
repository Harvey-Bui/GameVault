// Loads environment variables from backend/.env and exposes a typed config object.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim()),
  // If set (e.g. on Vercel), DATABASE_URL takes priority over the DB_* settings below.
  databaseUrl: process.env.DATABASE_URL || process.env.POSTGRES_URL || '',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || 'gamevault',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
};

if (!config.jwt.secret) {
  // Throw instead of process.exit so the error is visible in serverless logs too.
  throw new Error('JWT_SECRET is missing. Copy backend/.env.example to backend/.env and set it.');
}

module.exports = config;
