const AppError = require('../utils/AppError');
const { PAGINATION } = require('../constants/readings');
const { isValidDateString } = require('../utils/dates');

const parsePositiveInt = (raw, fallback, name) => {
  if (raw === undefined || raw === '') return fallback;
  if (!/^\d+$/.test(String(raw)) || Number(raw) < 1) {
    throw AppError.badRequest(`${name} must be a positive whole number.`, { field: name });
  }
  return Number(raw);
};

/** Parses ?page=&limit=&from=&to= for GET /readings. */
function parseListQuery(query = {}) {
  const page = parsePositiveInt(query.page, PAGINATION.defaultPage, 'page');
  const limit = Math.min(parsePositiveInt(query.limit, PAGINATION.defaultLimit, 'limit'), PAGINATION.maxLimit);

  for (const key of ['from', 'to']) {
    if (query[key] !== undefined && !isValidDateString(query[key])) {
      throw AppError.badRequest(`'${key}' must be a valid date (YYYY-MM-DD).`, { field: key });
    }
  }
  if (query.from && query.to && query.from > query.to) {
    throw AppError.badRequest("'from' must be on or before 'to'.", { field: 'from' });
  }
  return { page, limit, from: query.from || null, to: query.to || null };
}

module.exports = { parseListQuery };
