import { ApiError } from '../lib/ApiError.js';

export const routeNotFound = (_req, _res, next) =>
  next(new ApiError(404, 'NOT_FOUND', 'This address does not exist.'));

const fromLibrary = (error) => {
  if (error.type === 'entity.parse.failed') return new ApiError(400, 'INVALID_JSON', 'The request is not valid JSON.');
  if (error.type === 'entity.too.large') return new ApiError(413, 'TOO_LARGE', 'The request is too large.');
  if (error.code === 11000) return new ApiError(409, 'DUPLICATE', 'That already exists.');
  if (error.status >= 400 && error.status < 500) return new ApiError(error.status, 'BAD_REQUEST', 'The request could not be read.');
  return null;
};

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const known = error instanceof ApiError ? error : fromLibrary(error);
  if (!known) console.error(`${req.method} ${req.path} failed`, error);
  const { status, code, message, errors } =
    known ?? new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong on our side. Please try again.');
  res.status(status).json({ message, code, ...(errors && { errors }) });
}
