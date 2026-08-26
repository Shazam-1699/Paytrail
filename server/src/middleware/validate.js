import { ApiError } from '../utils/ApiError.js';

/**
 * Runs a zod schema over one part of the request and replaces it with the
 * parsed result, so handlers only ever see validated, coerced data.
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(ApiError.badRequest('Validation failed', details));
    }

    // Express 5 exposes req.query as a getter-only property, so the parsed
    // value has to be redefined rather than assigned.
    Object.defineProperty(req, source, {
      value: result.data,
      writable: true,
      configurable: true,
      enumerable: true,
    });
    return next();
  };
}
