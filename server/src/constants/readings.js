/** The four daily time slots, in display order. `key` is what is stored in the DB. */
const SLOTS = Object.freeze([
  { key: 'MORNING_FASTING', label: 'Morning (fasting)' },
  { key: 'AFTER_BREAKFAST', label: 'After breakfast' },
  { key: 'AFTER_LUNCH', label: 'After lunch' },
  { key: 'AFTER_DINNER', label: 'After dinner' },
]);

const SLOT_KEYS = SLOTS.map((s) => s.key);
const slotLabel = (key) => SLOTS.find((s) => s.key === key)?.label ?? key;

const VALUE_MIN = 40;
const VALUE_MAX = 600;
const MAX_READINGS_PER_DAY = 4;

const REPORT_TYPES = Object.freeze({
  daily: 'Daily',
  'month-to-date': 'Month-to-date',
  monthly: 'Monthly',
});

const PAGINATION = Object.freeze({ defaultPage: 1, defaultLimit: 20, maxLimit: 100 });

module.exports = {
  SLOTS, SLOT_KEYS, slotLabel, VALUE_MIN, VALUE_MAX, MAX_READINGS_PER_DAY, REPORT_TYPES, PAGINATION,
};
