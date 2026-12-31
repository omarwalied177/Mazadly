const jwt = require('jsonwebtoken');
const User = require('../models/User');

// No fallback secret: a hardcoded default would let anyone forge tokens.
if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is not set. Copy back-end/.env.example to back-end/.env and generate one with: openssl rand -hex 32');
}
// A short secret is a guessable secret. 32 hex characters is the floor.
if (process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET is too short. Generate one with: openssl rand -hex 32');
}

const JWT_SECRET = process.env.JWT_SECRET;
const ALGORITHM = 'HS256';

const bearerToken = (req) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
};

// Resolves the caller from the token. Returns { user } or { error }.
const resolveUser = async (token) => {
  let decoded;
  try {
    decoded = jwt.verify(token, JWT_SECRET, { algorithms: [ALGORITHM] });
  } catch {
    return { error: 'invalid token' };
  }

  const user = await User.findById(decoded.sub || decoded.id).select('-password');
  if (!user || !user.isActive) return { error: 'user not found' };

  // Changing a password bumps tokenVersion, which retires every token issued
  // before it. Without this a stolen token stays valid for its whole 7 days.
  if ((decoded.tv || 0) !== (user.tokenVersion || 0)) return { error: 'stale token' };

  return { user };
};

// Every route that needs a signed-in caller goes through this.
const protect = async (req, res, next) => {
  const token = bearerToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }
  try {
    const { user, error } = await resolveUser(token);
    if (error) {
      return res.status(401).json({ success: false, message: 'Not authorized, invalid token' });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Not authorized, invalid token' });
  }
};

// For public pages that show more to their owner: sets req.user when a valid
// token is present and never blocks the request.
const optionalProtect = async (req, res, next) => {
  const token = bearerToken(req);
  if (!token) return next();
  try {
    const { user } = await resolveUser(token);
    if (user) req.user = user;
  } catch {
    // An invalid token on a public page is the same as no token.
  }
  return next();
};

// Admin only
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  return res.status(403).json({ success: false, message: 'Admin access required' });
};

const generateToken = (user) => {
  return jwt.sign(
    { sub: String(user._id), tv: user.tokenVersion || 0 },
    JWT_SECRET,
    { algorithm: ALGORITHM, expiresIn: '7d' }
  );
};

module.exports = { protect, optionalProtect, adminOnly, generateToken };
