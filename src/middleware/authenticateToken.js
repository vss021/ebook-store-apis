import { ApiError } from '../lib/ApiError.js';
import { SESSION_COOKIE, readSessionToken } from '../lib/session.js';
import { User } from '../modules/users/user.model.js';

/** Loads the user behind the session cookie. Role always comes from the database, never the client. */
export async function authenticateToken(req, _res, next) {
  const claims = readSessionToken(req.cookies?.[SESSION_COOKIE]);
  const user = claims && (await User.findById(claims.sub).select('+tokenVersion').lean());
  if (!user || (user.tokenVersion ?? 0) !== claims.v) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue.');
  }
  req.user = user;
  next();
}

export function requireAdmin(req, _res, next) {
  if (req.user?.role !== 'admin') {
    throw new ApiError(403, 'FORBIDDEN', 'Only a store admin can do this.');
  }
  next();
}
