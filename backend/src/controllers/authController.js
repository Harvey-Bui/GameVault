// Registration, login and the current user's profile.
const bcrypt = require('bcrypt');
const { query } = require('../config/db');
const { signToken } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { Validator, EMAIL_RE, USERNAME_RE } = require('../utils/validate');

const SALT_ROUNDS = 10;
const PUBLIC_USER = 'user_id, username, email, role, display_name, bio, avatar_url, created_at';

// POST /api/auth/register
async function register(req, res) {
  const v = new Validator(req.body);
  const username = v.string('username', { required: true, min: 3, max: 30, pattern: USERNAME_RE, label: 'Username' });
  const email = v.string('email', { required: true, max: 255, pattern: EMAIL_RE, label: 'Email' });
  const password = v.string('password', { required: true, min: 8, max: 72, label: 'Password' });
  v.check();

  const taken = await query(
    'SELECT username, email FROM users WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($2)',
    [username, email]
  );
  if (taken.rowCount) {
    const clash = taken.rows[0].email.toLowerCase() === email.toLowerCase() ? 'Email' : 'Username';
    throw ApiError.conflict(`${clash} is already registered`);
  }

  // Only the bcrypt hash is stored – never the plain-text password.
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const { rows } = await query(
    `INSERT INTO users (username, email, password_hash, display_name)
     VALUES ($1, LOWER($2), $3, $1) RETURNING ${PUBLIC_USER}`,
    [username, email, passwordHash]
  );
  const user = rows[0];
  sendSuccess(res, { user, token: signToken(user) }, { status: 201, message: 'Account created' });
}

// POST /api/auth/login  (accepts username OR email in "login")
async function login(req, res) {
  const v = new Validator(req.body);
  const login = v.string('login', { required: true, label: 'Username or email' });
  const password = v.string('password', { required: true, label: 'Password' });
  v.check();

  const { rows } = await query(
    `SELECT ${PUBLIC_USER}, password_hash FROM users WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1)`,
    [login]
  );
  const found = rows[0];
  // Same message for "no such user" and "wrong password" so accounts cannot be enumerated.
  if (!found || !(await bcrypt.compare(password, found.password_hash))) {
    throw ApiError.unauthorized('Invalid username/email or password');
  }
  const { password_hash: _omit, ...user } = found;
  sendSuccess(res, { user, token: signToken(user) }, { message: `Welcome back, ${user.username}!` });
}

// GET /api/auth/me – profile plus quick stats
async function me(req, res) {
  const { rows } = await query(
    `SELECT ${PUBLIC_USER},
       (SELECT COUNT(*) FROM user_library WHERE user_id = u.user_id) AS library_count,
       (SELECT COUNT(*) FROM wishlist     WHERE user_id = u.user_id) AS wishlist_count,
       (SELECT COUNT(*) FROM cart_items   WHERE user_id = u.user_id) AS cart_count,
       (SELECT COUNT(*) FROM orders       WHERE user_id = u.user_id) AS order_count,
       (SELECT COUNT(*) FROM reviews      WHERE user_id = u.user_id) AS review_count,
       (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE user_id = u.user_id AND order_status = 'completed') AS total_spent
     FROM users u WHERE user_id = $1`,
    [req.user.user_id]
  );
  sendSuccess(res, rows[0]);
}

// PUT /api/auth/me – update profile fields (and optionally the password)
async function updateMe(req, res) {
  const v = new Validator(req.body);
  const displayName = v.string('display_name', { max: 60, label: 'Display name' });
  const bio = v.string('bio', { max: 500, label: 'Bio' });
  const avatarUrl = v.url('avatar_url', { label: 'Avatar URL' });
  const newPassword = v.string('new_password', { min: 8, max: 72, label: 'New password' });
  const currentPassword = v.string('current_password', { label: 'Current password' });
  if (newPassword && !currentPassword) v.errors.push('Current password is required to set a new password');
  v.check();

  if (newPassword) {
    const { rows } = await query('SELECT password_hash FROM users WHERE user_id = $1', [req.user.user_id]);
    if (!(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
      throw ApiError.badRequest('Current password is incorrect');
    }
    await query('UPDATE users SET password_hash = $1 WHERE user_id = $2', [
      await bcrypt.hash(newPassword, SALT_ROUNDS), req.user.user_id,
    ]);
  }

  // A field that was not sent keeps its old value (the boolean flag is false).
  // Sending an empty string clears the field (Validator returns null for it).
  const { rows } = await query(
    `UPDATE users SET
       display_name = CASE WHEN $1::boolean THEN $2 ELSE display_name END,
       bio          = CASE WHEN $3::boolean THEN $4 ELSE bio END,
       avatar_url   = CASE WHEN $5::boolean THEN $6 ELSE avatar_url END
     WHERE user_id = $7 RETURNING ${PUBLIC_USER}`,
    [displayName !== undefined, displayName ?? null, bio !== undefined, bio ?? null,
     avatarUrl !== undefined, avatarUrl ?? null, req.user.user_id]
  );
  sendSuccess(res, rows[0], { message: 'Profile updated' });
}

module.exports = { register, login, me, updateMe };
