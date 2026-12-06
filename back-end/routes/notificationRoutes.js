const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getNotifications, createNotification, markAllRead } = require('../controllers/notificationController');

router.use(protect);

router.get('/', getNotifications);
router.post('/', createNotification);
router.patch('/read-all', markAllRead);

module.exports = router;
