/**
 * Operational error that is safe to show to the client.
 * `field` points the UI at the input that caused it; `fields` carries several validation errors at once.
 */
class AppError extends Error {
  constructor(statusCode, message, { field = null, fields = null } = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.field = field;
    this.fields = fields;
  }

  static badRequest(message, opts) { return new AppError(400, message, opts); }
  static unauthorized(message = 'Please log in to continue.') { return new AppError(401, message); }
  static notFound(message = 'Resource not found.') { return new AppError(404, message); }
  static conflict(message, opts) { return new AppError(409, message, opts); }

  /** Build a 400 from a `{ field: message }` map; the first message becomes the headline. */
  static validation(errors) {
    const [field, message] = Object.entries(errors)[0];
    return new AppError(400, message, { field, fields: errors });
  }
}

module.exports = AppError;
