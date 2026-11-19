// Express application (kept separate from server.js so tests can import it).
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const config = require('./config/env');
const { query } = require('./config/db');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors({ origin: config.clientOrigins }));
app.use(express.json({ limit: '1mb' }));
if (config.nodeEnv !== 'test') app.use(morgan('dev'));

// Health check – also proves the database connection works.
app.get('/api/health', async (_req, res) => {
  const { rows } = await query('SELECT NOW() AS db_time, current_database() AS database');
  res.json({ success: true, data: { status: 'ok', ...rows[0] } });
});

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
