const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createOrder, getMyOrders, getSellingOrders, getAllOrders, getOrderById, updateOrderStatus, rateOrder,
} = require('../controllers/orderController');

// Every order route needs a caller: an order carries an address and a phone
// number, and nothing about it is public. routes.test.js enforces that.
router.route('/')
  .post(protect, createOrder)
  .get(protect, getAllOrders);

// Declared before /:id so "mine" and "selling" are not read as ids.
router.get('/mine', protect, getMyOrders);
router.get('/selling', protect, getSellingOrders);

router.route('/:id')
  .get(protect, getOrderById);

router.patch('/:id/status', protect, updateOrderStatus);
router.post('/:id/rating', protect, rateOrder);

module.exports = router;
