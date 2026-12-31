const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { generateToken } = require('../middleware/auth');
const { recordAudit } = require('../utils/audit');
const { verifyTotp, generateSecret, otpauthUrl } = require('../utils/totp');
const {
  asString, passwordProblem, emailProblem,
} = require('../policies/input');

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

// A bcrypt comparison against nothing, so a missing account takes as long as a
// wrong password and the response time does not say which addresses exist.
const DUMMY_HASH = bcrypt.hashSync('mazadly-no-such-account', 10);

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  token: generateToken(user),
});

const failLogin = async (req, user, reason) => {
  if (user) {
    user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
    if (user.failedLoginAttempts >= MAX_FAILED) {
      user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
      user.failedLoginAttempts = 0;
    }
    await user.save();
  }
  await recordAudit(req, {
    action: 'auth.login_failed',
    targetType: 'User',
    targetId: user ? user._id : undefined,
    after: { reason },
  });
};

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const body = req.body || {};
    const name = asString(body.name, 80);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : undefined;
    const password = body.password;

    if (!name) return res.status(400).json({ success: false, message: 'Name is required' });
    const emailIssue = emailProblem(email);
    if (emailIssue) return res.status(400).json({ success: false, message: emailIssue });
    const passwordIssue = passwordProblem(password);
    if (passwordIssue) return res.status(400).json({ success: false, message: passwordIssue });

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const user = await User.create({ name, email, password });
    await recordAudit(req, {
      action: 'auth.register', targetType: 'User', targetId: user._id, after: { role: user.role },
    });

    return res.status(201).json({ success: true, data: publicUser(user) });
  } catch (error) {
    // A duplicate key race lands here; anything else is our fault, not a 400.
    if (error && error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }
    console.error('register failed:', error.message);
    return res.status(500).json({ success: false, message: 'Could not create the account' });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const body = req.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : null;
    const password = typeof body.password === 'string' ? body.password : null;
    const code = asString(body.totp, 12);

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findOne({ email }).select('+totpSecret');

    if (!user) {
      await bcrypt.compare(password, DUMMY_HASH);
      await failLogin(req, null, 'no_such_account');
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (user.isLocked()) {
      await recordAudit(req, {
        action: 'auth.login_blocked', targetType: 'User', targetId: user._id, after: { reason: 'locked' },
      });
      return res.status(429).json({
        success: false,
        message: 'Too many failed attempts. Try again in a few minutes.',
      });
    }

    if (!user.isActive) {
      await failLogin(req, user, 'inactive');
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const match = await user.comparePassword(password);
    if (!match) {
      await failLogin(req, user, 'bad_password');
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (user.totpEnabled) {
      if (!code) {
        return res.status(401).json({
          success: false, twoFactorRequired: true, message: 'Enter the code from your authenticator app',
        });
      }
      if (!verifyTotp(user.totpSecret, code)) {
        await failLogin(req, user, 'bad_totp');
        return res.status(401).json({
          success: false, twoFactorRequired: true, message: 'That code is not valid',
        });
      }
    }

    if (user.failedLoginAttempts || user.lockUntil) {
      user.failedLoginAttempts = 0;
      user.lockUntil = undefined;
      await user.save();
    }

    await recordAudit(req, { action: 'auth.login', targetType: 'User', targetId: user._id });
    return res.json({ success: true, data: publicUser(user) });
  } catch (error) {
    console.error('login failed:', error.message);
    return res.status(500).json({ success: false, message: 'Could not sign you in' });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({
    success: true,
    data: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      twoFactorEnabled: Boolean(req.user.totpEnabled),
    },
  });
};

// PUT /api/auth/profile
const updateProfile = async (req, res) => {
  try {
    const body = req.body || {};
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const name = body.name === undefined ? undefined : asString(body.name, 80);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : undefined;

    if (name !== undefined && !name) {
      return res.status(400).json({ success: false, message: 'Name cannot be empty' });
    }
    if (email !== undefined) {
      const emailIssue = emailProblem(email);
      if (emailIssue) return res.status(400).json({ success: false, message: emailIssue });
      if (email !== user.email) {
        const taken = await User.findOne({ email });
        if (taken) return res.status(400).json({ success: false, message: 'Email already in use' });
      }
    }

    const before = { name: user.name, email: user.email };
    if (name) user.name = name;
    if (email) user.email = email;
    await user.save();

    await recordAudit(req, {
      action: 'auth.profile_updated',
      targetType: 'User',
      targetId: user._id,
      before: { nameChanged: before.name !== user.name, emailChanged: before.email !== user.email },
    });

    return res.status(200).json({ success: true, data: publicUser(user) });
  } catch (error) {
    console.error('profile update failed:', error.message);
    return res.status(400).json({ success: false, message: 'Could not update the profile' });
  }
};

// PUT /api/auth/password
const changePassword = async (req, res) => {
  try {
    const body = req.body || {};
    const current = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const next = body.newPassword;

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const matches = await user.comparePassword(current);
    if (!matches) {
      await recordAudit(req, {
        action: 'auth.password_change_failed', targetType: 'User', targetId: user._id,
      });
      return res.status(401).json({ success: false, message: 'That is not your current password' });
    }

    const issue = passwordProblem(next);
    if (issue) return res.status(400).json({ success: false, message: issue });
    if (current === next) {
      return res.status(400).json({ success: false, message: 'Choose a password you have not used here' });
    }

    user.password = next;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    await recordAudit(req, {
      action: 'auth.password_changed', targetType: 'User', targetId: user._id,
      after: { sessionsInvalidated: true },
    });

    return res.status(200).json({ success: true, data: publicUser(user) });
  } catch (error) {
    console.error('password change failed:', error.message);
    return res.status(400).json({ success: false, message: 'Could not change the password' });
  }
};

// POST /api/auth/logout-all
const logoutAll = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    await recordAudit(req, {
      action: 'auth.sessions_revoked', targetType: 'User', targetId: user._id,
    });
    return res.status(200).json({ success: true, message: 'Every session has been signed out' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not sign the sessions out' });
  }
};

// POST /api/auth/2fa/setup  - mints a secret, does not switch 2FA on yet.
const setupTwoFactor = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('+totpSecret');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.totpEnabled) {
      return res.status(400).json({ success: false, message: 'Two-factor is already on' });
    }

    const secret = generateSecret();
    user.totpSecret = secret;
    await user.save();
    await recordAudit(req, { action: 'auth.2fa_setup_started', targetType: 'User', targetId: user._id });

    return res.status(200).json({
      success: true,
      data: { secret, otpauth: otpauthUrl(secret, user.email) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not start two-factor setup' });
  }
};

// POST /api/auth/2fa/enable
const enableTwoFactor = async (req, res) => {
  try {
    const code = asString((req.body || {}).code, 12);
    const user = await User.findById(req.user._id).select('+totpSecret');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (!user.totpSecret) {
      return res.status(400).json({ success: false, message: 'Start the setup first' });
    }
    if (!verifyTotp(user.totpSecret, code)) {
      return res.status(400).json({ success: false, message: 'That code is not valid' });
    }

    user.totpEnabled = true;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    await recordAudit(req, { action: 'auth.2fa_enabled', targetType: 'User', targetId: user._id });

    return res.status(200).json({ success: true, data: publicUser(user) });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not switch two-factor on' });
  }
};

// POST /api/auth/2fa/disable
const disableTwoFactor = async (req, res) => {
  try {
    const body = req.body || {};
    const password = typeof body.password === 'string' ? body.password : '';
    const code = asString(body.code, 12);

    const user = await User.findById(req.user._id).select('+totpSecret');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (!user.totpEnabled) {
      return res.status(400).json({ success: false, message: 'Two-factor is not on' });
    }

    const matches = await user.comparePassword(password);
    if (!matches || !verifyTotp(user.totpSecret, code)) {
      return res.status(401).json({ success: false, message: 'Password or code is not correct' });
    }

    user.totpEnabled = false;
    user.totpSecret = undefined;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    await recordAudit(req, { action: 'auth.2fa_disabled', targetType: 'User', targetId: user._id });

    return res.status(200).json({ success: true, data: publicUser(user) });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not switch two-factor off' });
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  logoutAll,
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
};
