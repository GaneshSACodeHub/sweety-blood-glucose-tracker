const fs = require('fs');
const path = require('path');
const { pool } = require('./pool');

async function runMigrations() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
}

if (require.main === module) {
  const { assertRequiredEnv } = require('../config/env');
  assertRequiredEnv();
  runMigrations()
    .then(() => console.log('✔ Database schema is up to date'))
    .catch((err) => {
      console.error('✖ Migration failed:', err.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}

module.exports = { runMigrations };
