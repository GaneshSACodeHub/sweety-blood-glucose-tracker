const { VALUE_MIN, VALUE_MAX, MAX_READINGS_PER_DAY } = require('../constants/readings');

const article = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a');

/** Every user-facing validation message lives here so the API and tests stay in sync. */
module.exports = {
  VALUE_REQUIRED: 'Please enter a glucose value.',
  VALUE_RANGE: `Value must be between ${VALUE_MIN} and ${VALUE_MAX} mg/dl.`,
  DATE_REQUIRED: 'Please choose a date.',
  DATE_INVALID: 'Please enter a valid date (YYYY-MM-DD).',
  DATE_FUTURE: 'Date cannot be in the future.',
  SLOT_REQUIRED: 'Please choose a time slot.',
  SLOT_INVALID: 'Please choose a valid time slot.',
  DUPLICATE_SLOT: (label) => `You already have ${article(label)} ${label} reading for this date.`,
  DAILY_LIMIT: `You can add only ${MAX_READINGS_PER_DAY} readings per day.`,

  NAME_REQUIRED: 'Please enter your name.',
  NAME_LENGTH: 'Name must be between 2 and 100 characters.',
  EMAIL_REQUIRED: 'Please enter your email.',
  EMAIL_INVALID: 'Please enter a valid email address.',
  PASSWORD_REQUIRED: 'Please enter a password.',
  PASSWORD_WEAK: 'Password must be at least 8 characters and include a letter and a number.',
  EMAIL_TAKEN: 'An account with this email already exists.',
  INVALID_CREDENTIALS: 'Invalid email or password.',
};
