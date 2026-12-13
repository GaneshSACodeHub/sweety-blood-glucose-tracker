const M = require('./messages');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const isBlank = (v) => typeof v !== 'string' || v.trim() === '';

function validateRegister({ name, email, password } = {}) {
  const errors = {};
  if (isBlank(name)) errors.name = M.NAME_REQUIRED;
  else if (name.trim().length < 2 || name.trim().length > 100) errors.name = M.NAME_LENGTH;

  if (isBlank(email)) errors.email = M.EMAIL_REQUIRED;
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = M.EMAIL_INVALID;

  if (isBlank(password)) errors.password = M.PASSWORD_REQUIRED;
  else if (password.length < 8 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = M.PASSWORD_WEAK; // 72 = bcrypt's input limit
  }

  return {
    errors,
    data: Object.keys(errors).length
      ? null
      : { name: name.trim(), email: email.trim().toLowerCase(), password },
  };
}

function validateLogin({ email, password } = {}) {
  const errors = {};
  if (isBlank(email)) errors.email = M.EMAIL_REQUIRED;
  if (isBlank(password)) errors.password = M.PASSWORD_REQUIRED;
  return {
    errors,
    data: Object.keys(errors).length ? null : { email: email.trim().toLowerCase(), password },
  };
}

module.exports = { validateRegister, validateLogin };
