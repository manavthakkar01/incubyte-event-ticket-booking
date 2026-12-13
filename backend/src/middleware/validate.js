const AppError = require('../utils/AppError');

const formatIssues = (issues) =>
  issues.map((issue) => ({
    field: issue.path.join('.') || null,
    message: issue.message,
  }));

/**
 * Validates and normalises request input against zod schemas.
 * On success the parsed (trimmed, coerced) values replace the raw input,
 * so controllers only ever see clean data.
 *
 * @param {{ body?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny }} schemas
 */
const validate = (schemas) => (req, res, next) => {
  for (const source of ['body', 'query']) {
    const schema = schemas[source];
    if (!schema) continue;

    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      return next(
        AppError.badRequest(
          'VALIDATION_ERROR',
          result.error.issues[0]?.message || 'Invalid request',
          formatIssues(result.error.issues),
        ),
      );
    }
    // req.query is a getter in some Express versions, so store parsed query separately.
    if (source === 'query') req.validatedQuery = result.data;
    else req.body = result.data;
  }
  return next();
};

module.exports = validate;
