const { Pool, types } = require('pg');
const { env } = require('../config/env');

// Return DATE columns as 'YYYY-MM-DD' strings instead of JS Date objects (which shift with time zones).
types.setTypeParser(1082, (value) => value);

const pool = new Pool({
  connectionString: env.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30_000,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL client error', err);
});

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
};
