import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { ApiError } from '../lib/ApiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export const corsPolicy = cors({ origin: env.CLIENT_ORIGINS, credentials: true });

/** CSRF guard: needed because the cookie may be sent cross-site when COOKIE_SAMESITE=none. */
export function rejectForeignOrigins(req, _res, next) {
  const origin = req.get('origin');
  if (!SAFE_METHODS.has(req.method) && origin && !env.CLIENT_ORIGINS.includes(origin)) {
    throw new ApiError(403, 'ORIGIN_NOT_ALLOWED', 'This site may not call the store API.');
  }
  next();
}

const limiter = (limit, windowMs) =>
  rateLimit({
    limit,
    windowMs,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new ApiError(429, 'RATE_LIMITED', 'Too many attempts. Wait a few minutes and try again.')),
  });

export const authLimiter = (limit = env.AUTH_RATE_LIMIT) => limiter(limit, 15 * 60 * 1000);
export const apiLimiter = () => limiter(600, 5 * 60 * 1000);
