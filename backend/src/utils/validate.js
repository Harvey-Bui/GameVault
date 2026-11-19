// Small, dependency-free input validation helpers.
// Each helper returns the cleaned value or pushes a message into `errors`.
const ApiError = require('./ApiError');

/** Parse a positive integer route/body id or throw 400. */
function parseId(value, name = 'id') {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw ApiError.badRequest(`${name} must be a positive integer`);
  return n;
}

/** Collects validation errors, then throws one 400 with all details. */
class Validator {
  constructor(body = {}) {
    this.body = body || {};
    this.errors = [];
  }

  string(field, { required = false, min = 0, max = 10000, pattern, label = field } = {}) {
    const raw = this.body[field];
    if (raw === undefined || raw === null || String(raw).trim() === '') {
      if (required) this.errors.push(`${label} is required`);
      return raw === undefined ? undefined : null;
    }
    if (typeof raw !== 'string') { this.errors.push(`${label} must be text`); return undefined; }
    const v = raw.trim();
    if (v.length < min) this.errors.push(`${label} must be at least ${min} characters`);
    if (v.length > max) this.errors.push(`${label} must be at most ${max} characters`);
    if (pattern && !pattern.test(v)) this.errors.push(`${label} has an invalid format`);
    return v;
  }

  number(field, { required = false, min = -Infinity, max = Infinity, integer = false, label = field } = {}) {
    const raw = this.body[field];
    if (raw === undefined || raw === null || raw === '') {
      if (required) this.errors.push(`${label} is required`);
      return undefined;
    }
    const v = Number(raw);
    if (Number.isNaN(v)) { this.errors.push(`${label} must be a number`); return undefined; }
    if (integer && !Number.isInteger(v)) this.errors.push(`${label} must be a whole number`);
    if (v < min || v > max) this.errors.push(`${label} must be between ${min} and ${max}`);
    return v;
  }

  date(field, { required = false, label = field } = {}) {
    const raw = this.body[field];
    if (!raw) { if (required) this.errors.push(`${label} is required`); return undefined; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(Date.parse(raw))) {
      this.errors.push(`${label} must be a date in YYYY-MM-DD format`);
      return undefined;
    }
    return raw;
  }

  url(field, opts = {}) {
    const v = this.string(field, { ...opts, max: 2000 });
    if (v && !/^https?:\/\/\S+$/i.test(v)) this.errors.push(`${opts.label || field} must be an http(s) URL`);
    return v;
  }

  boolean(field) {
    const raw = this.body[field];
    if (raw === undefined) return undefined;
    return raw === true || raw === 'true';
  }

  /** Throw a single 400 if anything failed. */
  check() {
    if (this.errors.length) throw ApiError.badRequest('Validation failed', this.errors);
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9_]+$/;

module.exports = { parseId, Validator, EMAIL_RE, USERNAME_RE };
