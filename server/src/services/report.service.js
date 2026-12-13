const db = require('../db/pool');
const { getReportRange } = require('../utils/dates');
const { REPORT_TYPES } = require('../constants/readings');
const { toReading, COLUMNS } = require('./reading.service');

/**
 * Highest, lowest, average (1 decimal) and count for a report type around the selected date,
 * plus the readings in that range (the daily view lists them; month views chart them).
 */
async function getReport(userId, type, selectedDate) {
  const range = getReportRange(type, selectedDate);
  const params = [userId, range.from, range.to];

  const [statsResult, readingsResult] = await Promise.all([
    db.query(
      `SELECT COUNT(*)::int                       AS count,
              MAX(value_mgdl)                     AS highest,
              MIN(value_mgdl)                     AS lowest,
              ROUND(AVG(value_mgdl)::numeric, 1)  AS average
         FROM readings
        WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
      params,
    ),
    db.query(
      `SELECT ${COLUMNS} FROM readings
        WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
        ORDER BY reading_date ASC, slot ASC`,
      params,
    ),
  ]);

  const s = statsResult.rows[0];
  return {
    type,
    title: REPORT_TYPES[type],
    selectedDate,
    range,
    summary: {
      count: s.count,
      highest: s.count ? s.highest : null,
      lowest: s.count ? s.lowest : null,
      average: s.count ? Number(s.average) : null, // NUMERIC comes back as a string
    },
    readings: readingsResult.rows.map(toReading),
  };
}

module.exports = { getReport };
