export const SLOTS = [
  { key: 'MORNING_FASTING', label: 'Morning (fasting)' },
  { key: 'AFTER_BREAKFAST', label: 'After breakfast' },
  { key: 'AFTER_LUNCH', label: 'After lunch' },
  { key: 'AFTER_DINNER', label: 'After dinner' },
];

export const slotLabel = (key) => SLOTS.find((s) => s.key === key)?.label ?? key;

export const VALUE_MIN = 40;
export const VALUE_MAX = 600;

export const REPORT_TYPES = [
  { key: 'daily', label: 'Daily' },
  { key: 'month-to-date', label: 'Month to date' },
  { key: 'monthly', label: 'Last month' },
];
