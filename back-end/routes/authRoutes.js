const express = require('express');
const router = express.Router();
const {
  register, login, getMe, updateProfile, changePassword,
  logoutAll, setupTwoFactor, enableTwoFactor, disableTwoFactor,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/password', protect, changePassword);
router.post('/logout-all', protect, logoutAll);
router.post('/2fa/setup', protect, setupTwoFactor);
router.post('/2fa/enable', protect, enableTwoFactor);
router.post('/2fa/disable', protect, disableTwoFactor);

module.exports = router;
