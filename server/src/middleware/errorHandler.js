const AppError = require('../utils/AppError');
const { env } = require('../config/env');

function notFound(req, res, next) {
  next(AppError.notFound(`Route ${req.method} ${req.originalUrl} not found.`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Request body is not valid JSON.' } });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { message: err.message, field: err.field, fields: err.fields },
    });
  }

  if (!env.isTest) console.error(err);
  return res.status(500).json({ error: { message: 'Something went wrong on our side. Please try again.' } });
}

module.exports = { notFound, errorHandler };
