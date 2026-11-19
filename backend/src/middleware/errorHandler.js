// Central error handling: converts thrown errors into the standard JSON error shape.
const ApiError = require('../utils/ApiError');

function notFound(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

// PostgreSQL error codes we translate into friendly HTTP errors.
const PG_ERRORS = {
  23505: [409, 'This record already exists'],              // unique_violation
  23503: [409, 'This record is referenced by other data'],  // foreign_key_violation
  23514: [400, 'A value is outside the allowed range'],     // check_violation
  23502: [400, 'A required value is missing'],              // not_null_violation
  '22P02': [400, 'Invalid input format'],                    // invalid_text_representation
};

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON';
  } else if (err.code && PG_ERRORS[err.code]) {
    [status, message] = PG_ERRORS[err.code];
    if (err.constraint) details = [`constraint: ${err.constraint}`];
  } else if (!(err instanceof ApiError) && status === 500) {
    console.error(err);
    message = 'Internal server error';
  }

  const body = { success: false, error: { message } };
  if (details) body.error.details = details;
  res.status(status).json(body);
}

module.exports = { notFound, errorHandler };
