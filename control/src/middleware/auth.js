import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { createCentralAuth } from './centralAuth.js';

export const SESSION_COOKIE_NAME = 'dm_session';
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function cookieOptions(config) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.NODE_ENV === 'production',
  };
}

export function issueSessionCookie(res, user, config) {
  const token = jwt.sign(
    { sub: user._id.toString(), tokenVersion: user.tokenVersion },
    config.JWT_SECRET,
    { expiresIn: '7d' },
  );
  res.cookie(SESSION_COOKIE_NAME, token, {
    ...cookieOptions(config),
    maxAge: SESSION_MAX_AGE_MS,
  });
}

export function clearSessionCookie(res, config) {
  res.clearCookie(SESSION_COOKIE_NAME, cookieOptions(config));
}

// The one auth middleware for every protected route. Sets req.auth = { source, id } always, and
// req.user (the User document) only for cookie sessions: central identities have no User.
export function requireAuth(config) {
  const central = createCentralAuth(config);
  return async function authMiddleware(req, res, next) {
    if (central.handles(req)) {
      const result = central.authenticate(req);
      if (!result.auth) {
        if (result.status === 401) res.set('WWW-Authenticate', 'Bearer');
        return res.status(result.status).json({ error: result.message });
      }
      req.auth = result.auth;
      return next();
    }

    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (!token) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    let payload;
    try {
      payload = jwt.verify(token, config.JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const user = await User.findById(payload.sub);
    if (!user || user.tokenVersion !== payload.tokenVersion) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    req.user = user;
    req.auth = { source: 'local', id: user._id.toString() };
    next();
  };
}
