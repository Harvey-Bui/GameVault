// JWT authentication and role-based authorization middleware.
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');

/** Read "Authorization: Bearer <token>" and return the verified payload (or null). */
function readToken(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  try {
    return jwt.verify(token, config.jwt.secret);
  } catch {
    throw ApiError.unauthorized('Your session has expired. Please log in again.');
  }
}

/**
 * Require a logged-in user. The user is re-loaded from the database so that a
 * deleted account or a changed role takes effect immediately.
 */
async function authenticate(req, _res, next) {
  const payload = readToken(req);
  if (!payload) throw ApiError.unauthorized();
  const { rows } = await query(
    'SELECT user_id, username, email, role FROM users WHERE user_id = $1',
    [payload.userId]
  );
  if (!rows[0]) throw ApiError.unauthorized('Account no longer exists');
  req.user = rows[0];
  next();
}

/** Attach req.user when a valid token is present, but never reject the request. */
async function optionalAuth(req, _res, next) {
  try {
    const payload = readToken(req);
    if (payload) {
      const { rows } = await query(
        'SELECT user_id, username, email, role FROM users WHERE user_id = $1',
        [payload.userId]
      );
      req.user = rows[0] || null;
    }
  } catch {
    req.user = null; // an expired token on a public page just means "guest"
  }
  next();
}

/** Must run after authenticate. Blocks non-admin users with 403. */
function requireAdmin(req, _res, next) {
  if (req.user?.role !== 'admin') throw ApiError.forbidden('Administrator access required');
  next();
}

function signToken(user) {
  return jwt.sign({ userId: user.user_id, role: user.role }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
}

module.exports = { authenticate, optionalAuth, requireAdmin, signToken };
