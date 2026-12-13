const authService = require('../services/auth.service');
const AppError = require('../utils/AppError');
const { validateRegister, validateLogin } = require('../validators/auth.validator');

async function register(req, res) {
  const { errors, data } = validateRegister(req.body);
  if (!data) throw AppError.validation(errors);
  res.status(201).json(await authService.register(data));
}

async function login(req, res) {
  const { errors, data } = validateLogin(req.body);
  if (!data) throw AppError.validation(errors);
  res.json(await authService.login(data));
}

async function me(req, res) {
  res.json({ user: await authService.getById(req.user.id) });
}

module.exports = { register, login, me };
