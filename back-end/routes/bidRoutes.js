const express = require('express');
const router = express.Router();
const { getMyBids } = require('../controllers/bidController');

router.get('/mine', getMyBids);

module.exports = router;
