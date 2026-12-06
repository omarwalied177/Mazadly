const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getMyBids } = require('../controllers/bidController');

// Bids belong to the signed-in user; the token decides whose bids these are.
router.get('/mine', protect, getMyBids);

module.exports = router;
