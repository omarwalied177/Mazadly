const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: {
    type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254,
  },
  // 72 bytes is bcrypt's limit; anything longer is silently ignored, so it is
  // refused instead of accepted and half-used.
  password: { type: String, required: true, minlength: 10, maxlength: 72 },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  isActive: { type: Boolean, default: true },

  // Bumped on password change or 2FA change; tokens carrying an older value
  // stop working immediately.
  tokenVersion: { type: Number, default: 0 },

  // Per-account lockout, so guessing is throttled even across many IPs.
  failedLoginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date },

  // Optional second factor for admin accounts. The secret is never sent to a
  // client and never returned by a query unless asked for by name.
  totpSecret: { type: String, select: false },
  totpEnabled: { type: Boolean, default: false },
}, {
  timestamps: true,
});

// Mongoose 9 runs hooks as promises: no next() callback.
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Account is locked when lockUntil is in the future.
userSchema.methods.isLocked = function isLocked(now = new Date()) {
  return Boolean(this.lockUntil && this.lockUntil > now);
};

module.exports = mongoose.model('User', userSchema);
