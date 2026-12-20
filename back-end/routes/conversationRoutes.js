const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  startConversation, listConversations, getMessages, sendMessage, unreadCount,
} = require('../controllers/conversationController');

router.get('/unread-count', protect, unreadCount);
router.route('/').get(protect, listConversations).post(protect, startConversation);
router.route('/:id/messages').get(protect, getMessages).post(protect, sendMessage);

module.exports = router;
