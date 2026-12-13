const db = require('../db/pool');
const AppError = require('../utils/AppError');
const M = require('../validators/messages');
const { MAX_READINGS_PER_DAY, slotLabel } = require('../constants/readings');

const toReading = (row) => ({
  id: row.id,
  date: row.reading_date,
  slot: row.slot,
  slotLabel: slotLabel(row.slot),
  value: row.value_mgdl,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const COLUMNS = 'id, reading_date, slot, value_mgdl, created_at, updated_at';

/**
 * Enforces the per-day rules against what is already stored.
 * The day limit is checked first: when a day is full that is the most useful message.
 * `excludeId` lets an edit ignore the reading being edited.
 */
async function assertDayRules(userId, { date, slot }, excludeId = null) {
  const { rows } = await db.query(
    `SELECT id, slot FROM readings
      WHERE user_id = $1 AND reading_date = $2 AND ($3::int IS NULL OR id <> $3)`,
    [userId, date, excludeId],
  );
  if (rows.length >= MAX_READINGS_PER_DAY) {
    throw AppError.conflict(M.DAILY_LIMIT, { field: 'date' });
  }
  if (rows.some((r) => r.slot === slot)) {
    throw AppError.conflict(M.DUPLICATE_SLOT(slotLabel(slot)), { field: 'slot' });
  }
}

/** The unique constraint is the safety net if two requests race past assertDayRules. */
function mapConstraintError(err, slot) {
  if (err.code === '23505') return AppError.conflict(M.DUPLICATE_SLOT(slotLabel(slot)), { field: 'slot' });
  return err;
}

async function list(userId, { page, limit, from, to }) {
  const params = [userId];
  let where = 'WHERE user_id = $1';
  if (from) { params.push(from); where += ` AND reading_date >= $${params.length}`; }
  if (to) { params.push(to); where += ` AND reading_date <= $${params.length}`; }

  const countResult = await db.query(`SELECT COUNT(*)::int AS total FROM readings ${where}`, params);
  const total = countResult.rows[0].total;

  const offset = (page - 1) * limit;
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM readings ${where}
      ORDER BY reading_date DESC, slot ASC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset],
  );

  return {
    data: rows.map(toReading),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

async function getById(userId, id) {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM readings WHERE id = $1 AND user_id = $2`, [id, userId]);
  // 404 (not 403) for other users' readings so we never reveal that the id exists.
  if (!rows[0]) throw AppError.notFound('Reading not found.');
  return toReading(rows[0]);
}

async function create(userId, data) {
  await assertDayRules(userId, data);
  try {
    const { rows } = await db.query(
      `INSERT INTO readings (user_id, reading_date, slot, value_mgdl)
       VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
      [userId, data.date, data.slot, data.value],
    );
    return toReading(rows[0]);
  } catch (err) {
    throw mapConstraintError(err, data.slot);
  }
}

async function update(userId, id, data) {
  await getById(userId, id); // ownership + existence
  await assertDayRules(userId, data, id);
  try {
    const { rows } = await db.query(
      `UPDATE readings
          SET reading_date = $1, slot = $2, value_mgdl = $3, updated_at = NOW()
        WHERE id = $4 AND user_id = $5
      RETURNING ${COLUMNS}`,
      [data.date, data.slot, data.value, id, userId],
    );
    return toReading(rows[0]);
  } catch (err) {
    throw mapConstraintError(err, data.slot);
  }
}

async function remove(userId, id) {
  const { rowCount } = await db.query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [id, userId]);
  if (!rowCount) throw AppError.notFound('Reading not found.');
}

module.exports = { list, getById, create, update, remove, toReading, COLUMNS };
