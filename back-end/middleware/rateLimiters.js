const rateLimit = require('express-rate-limit');

const message = (text) => ({ success: false, message: text });

// Everything, so a single caller cannot hammer the API.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: message('Too many requests. Try again in a few minutes.'),
});

// Every write, so creating listings, bids, offers and messages is throttled
// even when the credential endpoints are not involved.
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => ['GET', 'HEAD', 'OPTIONS'].includes(req.method),
  message: message('Too many changes at once. Try again in a few minutes.'),
});

// Credentials only. Paired with the per-account lockout in the auth controller:
// this one stops one IP, that one stops one account across many IPs.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: message('Too many attempts. Try again in 15 minutes.'),
});

module.exports = { apiLimiter, writeLimiter, authLimiter };
