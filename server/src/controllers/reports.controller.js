const reportService = require('../services/report.service');
const AppError = require('../utils/AppError');
const M = require('../validators/messages');
const { REPORT_TYPES } = require('../constants/readings');
const { isValidDateString, todayIn } = require('../utils/dates');
const { env } = require('../config/env');

async function getReport(req, res) {
  const { type } = req.params;
  if (!REPORT_TYPES[type]) {
    throw AppError.notFound(`Unknown report type. Use one of: ${Object.keys(REPORT_TYPES).join(', ')}.`);
  }

  const today = todayIn(env.appTimezone);
  const date = req.query.date || today;
  if (!isValidDateString(date)) throw AppError.badRequest(M.DATE_INVALID, { field: 'date' });
  if (date > today) throw AppError.badRequest(M.DATE_FUTURE, { field: 'date' });

  res.json({ data: await reportService.getReport(req.user.id, type, date) });
}

module.exports = { getReport };
