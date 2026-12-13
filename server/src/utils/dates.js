/**
 * Date helpers that work on plain 'YYYY-MM-DD' strings.
 * Calendar dates are kept as strings end-to-end to avoid time-zone drift between client, server and DB.
 */
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const pad = (n) => String(n).padStart(2, '0');
const toDateString = (year, month, day) => `${year}-${pad(month)}-${pad(day)}`;

function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Today's calendar date in the given IANA time zone, e.g. todayIn('Asia/Kolkata') -> '2026-10-15'. */
function todayIn(timeZone, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Number of days in a month (month is 1-12). */
const daysInMonth = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** Inclusive { from, to } range for a report type relative to the selected date. */
function getReportRange(type, selectedDate) {
  if (!isValidDateString(selectedDate)) throw new Error(`Invalid date: ${selectedDate}`);
  const [year, month] = selectedDate.split('-').map(Number);

  switch (type) {
    case 'daily':
      return { from: selectedDate, to: selectedDate };
    case 'month-to-date':
      return { from: toDateString(year, month, 1), to: selectedDate };
    case 'monthly': {
      const prevYear = month === 1 ? year - 1 : year;
      const prevMonth = month === 1 ? 12 : month - 1;
      return {
        from: toDateString(prevYear, prevMonth, 1),
        to: toDateString(prevYear, prevMonth, daysInMonth(prevYear, prevMonth)),
      };
    }
    default:
      throw new Error(`Unknown report type: ${type}`);
  }
}

/** Adds (or subtracts) whole days to a 'YYYY-MM-DD' string. */
function addDays(dateString, days) {
  const [y, m, d] = dateString.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return toDateString(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

module.exports = { isValidDateString, todayIn, getReportRange, addDays, daysInMonth, toDateString };
