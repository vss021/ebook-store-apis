import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const SESSION_COOKIE = 'ebookstore_session';

const cookieOptions = {
  httpOnly: true,
  sameSite: env.COOKIE_SAMESITE,
  secure: env.isProduction || env.COOKIE_SAMESITE === 'none',
  path: '/',
};

const maxAgeSeconds = env.SESSION_DAYS * 24 * 60 * 60;

/** `v` is the user's tokenVersion: changing the password bumps it and ends every older session. */
export function startSession(res, user) {
  const token = jwt.sign({ v: user.tokenVersion ?? 0 }, env.JWT_SECRET, {
    subject: String(user._id),
    expiresIn: maxAgeSeconds,
    algorithm: 'HS256',
  });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: maxAgeSeconds * 1000 });
}

export const endSession = (res) => res.clearCookie(SESSION_COOKIE, cookieOptions);

export function readSessionToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}
