import { SLOTS, VALUE_MAX, VALUE_MIN } from '../constants/readings';

/** Mirrors the API rules so most mistakes are caught before a request is sent. */
export function validateReadingForm({ date, slot, value }, today) {
  const errors = {};
  if (!date) errors.date = 'Please choose a date.';
  else if (date > today) errors.date = 'Date cannot be in the future.';

  if (!SLOTS.some((s) => s.key === slot)) errors.slot = 'Please choose a time slot.';

  const raw = String(value ?? '').trim();
  if (raw === '') errors.value = 'Please enter a glucose value.';
  else if (!/^\d+$/.test(raw) || Number(raw) < VALUE_MIN || Number(raw) > VALUE_MAX) {
    errors.value = `Value must be between ${VALUE_MIN} and ${VALUE_MAX} mg/dl.`;
  }
  return errors;
}

export function validateAuthForm({ name, email, password }, mode) {
  const errors = {};
  if (mode === 'register' && (!name || name.trim().length < 2)) errors.name = 'Please enter your name.';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) errors.email = 'Please enter a valid email address.';
  if (!password) errors.password = 'Please enter a password.';
  else if (mode === 'register' && (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password))) {
    errors.password = 'Password must be at least 8 characters and include a letter and a number.';
  }
  return errors;
}
