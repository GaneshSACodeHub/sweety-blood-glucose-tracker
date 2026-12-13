const { env, assertRequiredEnv } = require('./config/env');
const { createApp } = require('./app');
const { pool } = require('./db/pool');

async function start() {
  assertRequiredEnv();
  await pool.query('SELECT 1'); // verify the database is reachable before accepting traffic

  const server = createApp().listen(env.port, () => {
    console.log(`🩸 Sweety API listening on http://localhost:${env.port}/api`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down…`);
    server.close(() => pool.end().then(() => process.exit(0)));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('✖ Failed to start server:', err.message);
  process.exit(1);
});
