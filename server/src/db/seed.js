/**
 * Creates (or re-creates) a demo user with realistic readings from the 1st of the
 * previous month up to today, so every report type has data out of the box.
 *
 *   Email:    demo@sweety.app
 *   Password: Demo@1234
 */
const bcrypt = require('bcrypt');
const { pool } = require('./pool');
const { runMigrations } = require('./migrate');
const { env, assertRequiredEnv } = require('../config/env');
const { todayIn, addDays, toDateString } = require('../utils/dates');
const { SLOTS } = require('../constants/readings');

const DEMO_USER = { name: 'Demo Patient', email: 'demo@sweety.app', password: 'Demo@1234' };

// Small deterministic PRNG so every seed run produces the same data set.
function createRandom(seed = 42) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const VALUE_RANGES = {
  MORNING_FASTING: [82, 138],
  AFTER_BREAKFAST: [118, 205],
  AFTER_LUNCH: [125, 215],
  AFTER_DINNER: [120, 198],
};

function buildReadings(today, random) {
  const [y, m] = today.split('-').map(Number);
  const start = m === 1 ? toDateString(y - 1, 12, 1) : toDateString(y, m - 1, 1);

  const readings = [];
  for (let date = start; date <= today; date = addDays(date, 1)) {
    for (const { key } of SLOTS) {
      if (random() < 0.12) continue; // patients miss some readings
      const [min, max] = VALUE_RANGES[key];
      let value = Math.round(min + random() * (max - min));
      const r = random();
      if (r < 0.03) value = 55 + Math.round(random() * 12); // occasional low
      else if (r < 0.08) value = 230 + Math.round(random() * 90); // occasional high
      readings.push({ date, slot: key, value });
    }
  }
  return readings;
}

async function seed() {
  assertRequiredEnv();
  await runMigrations();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM users WHERE LOWER(email) = $1', [DEMO_USER.email]);

    const hash = await bcrypt.hash(DEMO_USER.password, env.bcryptSaltRounds);
    const { rows } = await client.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      [DEMO_USER.name, DEMO_USER.email, hash],
    );
    const userId = rows[0].id;

    const readings = buildReadings(todayIn(env.appTimezone), createRandom());
    const values = [];
    const placeholders = readings.map((r, i) => {
      values.push(userId, r.date, r.slot, r.value);
      const b = i * 4;
      return `($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4})`;
    });
    await client.query(
      `INSERT INTO readings (user_id, reading_date, slot, value_mgdl) VALUES ${placeholders.join(', ')}`,
      values,
    );

    await client.query('COMMIT');
    console.log(`✔ Seeded ${readings.length} readings for ${DEMO_USER.email} (password: ${DEMO_USER.password})`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  seed()
    .catch((err) => {
      console.error('✖ Seed failed:', err.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}

module.exports = { seed, buildReadings, DEMO_USER };
