const M = require('./messages');
const { SLOT_KEYS, VALUE_MIN, VALUE_MAX } = require('../constants/readings');
const { isValidDateString } = require('../utils/dates');

const isBlank = (v) => v === undefined || v === null || String(v).trim() === '';

/**
 * Validates the shape of a reading (rules that need no database).
 * Rules that depend on existing data (duplicate slot, 4-per-day) are enforced in the service.
 *
 * @param {{date?: string, slot?: string, value?: string|number}} input
 * @param {{today: string}} ctx today's date as 'YYYY-MM-DD'
 * @returns {{errors: Record<string,string>, data: {date:string, slot:string, value:number}|null}}
 */
function validateReading(input = {}, { today }) {
  const errors = {};
  const { date, slot, value } = input;

  if (isBlank(date)) errors.date = M.DATE_REQUIRED;
  else if (!isValidDateString(date)) errors.date = M.DATE_INVALID;
  else if (date > today) errors.date = M.DATE_FUTURE; // ISO strings compare chronologically

  if (isBlank(slot)) errors.slot = M.SLOT_REQUIRED;
  else if (!SLOT_KEYS.includes(slot)) errors.slot = M.SLOT_INVALID;

  let numericValue = null;
  if (isBlank(value)) {
    errors.value = M.VALUE_REQUIRED;
  } else if (typeof value === 'boolean' || !/^\d+$/.test(String(value).trim())) {
    errors.value = M.VALUE_RANGE; // decimals, negatives, text: not a whole number in range
  } else {
    numericValue = Number(String(value).trim());
    if (numericValue < VALUE_MIN || numericValue > VALUE_MAX) errors.value = M.VALUE_RANGE;
  }

  if (Object.keys(errors).length) return { errors, data: null };
  return { errors, data: { date, slot, value: numericValue } };
}

module.exports = { validateReading };
