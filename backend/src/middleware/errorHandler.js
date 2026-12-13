const AppError = require('../utils/AppError');
const env = require('../config/env');

const notFoundHandler = (req, res, next) => {
  next(AppError.notFound('ROUTE_NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`));
};

/**
 * Single place that turns errors into HTTP responses.
 * Shape: { error: { code, message, details? } }
 */
// Express recognises error middleware by its four parameters, so `next` must stay.
const errorHandler = (err, req, res, next) => {
  if (err instanceof AppError) {
    const body = { error: { code: err.code, message: err.message } };
    if (err.details) body.error.details = err.details;
    return res.status(err.statusCode).json(body);
  }

  // Malformed JSON body from express.json()
  if (err.type === 'entity.parse.failed') {
    return res
      .status(400)
      .json({ error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' } });
  }

  if (!env.isTest) {
    console.error(err);
  }
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
  });
};

module.exports = { notFoundHandler, errorHandler };
