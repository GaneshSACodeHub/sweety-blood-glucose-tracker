const pad = (n) => String(n).padStart(2, '0');

/** Today's date in the browser's time zone as 'YYYY-MM-DD'. */
export function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const toUtcDate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

const fmt = (s, opts) => toUtcDate(s).toLocaleDateString('en-GB', { timeZone: 'UTC', ...opts });

/** '2026-10-15' -> '15 Oct 2026' */
export const formatDate = (s) => fmt(s, { day: 'numeric', month: 'short', year: 'numeric' });

/** '2026-10-15' -> 'Thu, 15 Oct' */
export const formatWeekday = (s) => fmt(s, { weekday: 'short', day: 'numeric', month: 'short' });

/** '2026-10-15' -> '15 Oct' */
export const formatShort = (s) => fmt(s, { day: 'numeric', month: 'short' });

/** { from, to } -> '1 Oct – 15 Oct 2026' (or a single date) */
export function formatRange({ from, to }) {
  if (from === to) return formatDate(from);
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  return `${sameYear ? formatShort(from) : formatDate(from)} – ${formatDate(to)}`;
}

export function shiftDate(s, days) {
  const d = toUtcDate(s);
  d.setUTCDate(d.getUTCDate() + days);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
