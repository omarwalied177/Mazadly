const express = require('express');
const router = express.Router();
const { getSeller } = require('../controllers/sellerController');

// Public on purpose: a buyer has to be able to look at who they are paying
// before they sign up. The payload carries no email address and no order.
router.get('/:id', getSeller);

module.exports = router;
