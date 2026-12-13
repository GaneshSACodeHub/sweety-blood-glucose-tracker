const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');
const { env } = require('../config/env');

/** Requires a valid `Authorization: Bearer <token>` header and sets req.user = { id }. */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return next(AppError.unauthorized());

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.user = { id: Number(payload.sub) };
    return next();
  } catch {
    return next(AppError.unauthorized('Your session has expired. Please log in again.'));
  }
}

module.exports = { requireAuth };
