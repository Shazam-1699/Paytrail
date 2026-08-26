import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';
import { isProduction } from '../config/env.js';

export function notFound(_req, _res, next) {
  next(ApiError.notFound('Route not found'));
}

// eslint-disable-next-line no-unused-vars -- Express identifies error handlers by arity
export function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message || 'Something went wrong';
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid value for "${err.path}"`;
  } else if (err.code === 11000) {
    status = 409;
    message = 'That record already exists';
    details = err.keyValue;
  }

  if (status >= 500) {
    console.error('[error]', err);
  }

  res.status(status).json({
    error: { message, ...(details ? { details } : {}) },
    ...(isProduction || status < 500 ? {} : { stack: err.stack }),
  });
}
