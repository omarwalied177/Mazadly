const mongoose = require('mongoose');
const Ad = require('../models/Ad');
const Bid = require('../models/Bid');
const Order = require('../models/Order');
const { orderInput, ratingInput, asString } = require('../policies/input');
const orderPolicy = require('../policies/orders');
const { recordAudit } = require('../utils/audit');

const {
  canSeeOrder: canRead, canBuyFixed: canBuy, canOrderAuction: canSettle,
  canMoveOrder: canMove, amountFor: priceOf, canRateOrder: canRate,
} = orderPolicy;

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(String(value || ''));

// The winning bid of an auction, or null. Highest amount, earliest at equal
// amounts, so a tie cannot flip the winner between two reads.
const topBidFor = async (adId) => Bid.findOne({ ad: adId }).sort({ amount: -1, createdAt: 1 });

// Only the people on the order see the address and phone number. The admin
// list carries them because an admin may have to unstick a delivery, and it is
// an authenticated, role-checked route.
const shapeOrder = (order) => {
  const plain = typeof order.toObject === 'function' ? order.toObject() : { ...order };
  return plain;
};

const createOrder = async (req, res) => {
  try {
    const { value, error } = orderInput(req.body);
    if (error) return res.status(400).json({ success: false, message: error });

    const adId = asString(req.body && req.body.adId, 40);
    if (!adId || !isObjectId(adId)) {
      return res.status(400).json({ success: false, message: 'A listing is required' });
    }

    const ad = await Ad.findById(adId);
    if (!ad) return res.status(404).json({ success: false, message: 'That listing no longer exists' });

    const topBid = ad.listingType === 'auction' ? await topBidFor(ad._id) : null;

    const allowed = ad.listingType === 'fixed'
      ? canBuy(req.user, ad)
      : canSettle(req.user, ad, topBid);
    if (!allowed) {
      const message = ad.listingType === 'fixed'
        ? 'This listing cannot be bought'
        : 'Only the winning bidder can order this item, once the auction has ended';
      return res.status(403).json({ success: false, message });
    }

    const amount = priceOf(ad, topBid);
    if (amount == null || !(amount > 0)) {
      return res.status(400).json({ success: false, message: 'This listing has no price to charge' });
    }

    // One live order per buyer per listing. A cancelled one does not block a
    // second attempt.
    const existing = await Order.findOne({ ad: ad._id, buyer: req.user._id, status: { $ne: 'cancelled' } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'You already have an order for this item', data: existing });
    }

    // A fixed-price item is sold by being ordered. The conditional update is
    // what stops two buyers ordering the same item at the same moment.
    if (ad.listingType === 'fixed') {
      const claimed = await Ad.findOneAndUpdate(
        { _id: ad._id, status: 'active' },
        { $set: { status: 'sold' } },
        { returnDocument: 'after' },
      );
      if (!claimed) {
        return res.status(409).json({ success: false, message: 'Someone else bought this item first' });
      }
    }

    const order = await new Order({
      ad: ad._id,
      listingTitle: ad.title,
      buyer: req.user._id,
      seller: ad.createdBy || null,
      kind: ad.listingType,
      amount,
      paymentMethod: value.paymentMethod,
      shipping: value.shipping,
      timeline: [{ status: 'awaiting_payment', by: req.user._id }],
    }).save();

    await recordAudit(req, {
      action: 'order.created', targetType: 'Order', targetId: order._id,
      after: { ad: String(ad._id), amount, kind: ad.listingType },
    });

    return res.status(201).json({ success: true, data: shapeOrder(order) });
  } catch (err) {
    console.error('createOrder failed:', err.message);
    return res.status(500).json({ success: false, message: 'Could not create the order' });
  }
};

const listOrders = async (req, res, filter) => {
  const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(100);
  return res.status(200).json({
    success: true,
    count: orders.length,
    data: orders.map(shapeOrder),
  });
};

const getMyOrders = async (req, res) => {
  try {
    return await listOrders(req, res, { buyer: req.user._id });
  } catch (err) {
    console.error('getMyOrders failed:', err.message);
    return res.status(500).json({ success: false, message: 'Could not load your orders' });
  }
};

const getSellingOrders = async (req, res) => {
  try {
    return await listOrders(req, res, { seller: req.user._id });
  } catch (err) {
    console.error('getSellingOrders failed:', err.message);
    return res.status(500).json({ success: false, message: 'Could not load your sales' });
  }
};

// Admins only, and role-checked here rather than in the route so a new mount
// cannot forget it.
const getAllOrders = async (req, res) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Admins only' });
  }
  try {
    return await listOrders(req, res, {});
  } catch (err) {
    console.error('getAllOrders failed:', err.message);
    return res.status(500).json({ success: false, message: 'Could not load the orders' });
  }
};

const getOrderById = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (!canRead(req.user, order)) {
      return res.status(403).json({ success: false, message: 'That order is not yours' });
    }
    return res.status(200).json({ success: true, data: shapeOrder(order) });
  } catch (err) {
    console.error('getOrderById failed:', err.message);
    return res.status(500).json({ success: false, message: 'Could not load the order' });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (!canRead(req.user, order)) {
      return res.status(403).json({ success: false, message: 'That order is not yours' });
    }

    const next = asString(req.body && req.body.status, 30);
    if (!next) return res.status(400).json({ success: false, message: 'A status is required' });
    if (!canMove(req.user, order, next)) {
      return res.status(403).json({ success: false, message: `An order cannot move from ${order.status} to ${next} for you` });
    }

    const before = order.status;
    order.status = next;
    order.timeline.push({ status: next, by: req.user._id });
    await order.save();

    await recordAudit(req, {
      action: 'order.status', targetType: 'Order', targetId: order._id,
      before: { status: before }, after: { status: next },
    });

    return res.status(200).json({ success: true, data: shapeOrder(order) });
  } catch (err) {
    console.error('updateOrderStatus failed:', err.message);
    return res.status(500).json({ success: false, message: 'Could not update the order' });
  }
};

// The buyer's rating, once the order is finished. It is the only thing on the
// site a stranger can read that a seller cannot write about themselves.
const rateOrder = async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (!canRead(req.user, order)) {
      return res.status(403).json({ success: false, message: 'That order is not yours' });
    }
    if (!canRate(req.user, order)) {
      return res.status(403).json({
        success: false,
        message: 'Only the buyer can rate, only after confirming the item arrived, and only once',
      });
    }

    const { value, error } = ratingInput(req.body);
    if (error) return res.status(400).json({ success: false, message: error });

    order.rating = { ...value, at: new Date(), by: req.user._id };
    await order.save();

    await recordAudit(req, {
      action: 'order.rated', targetType: 'Order', targetId: order._id,
      after: { score: value.score },
    });

    return res.status(200).json({ success: true, data: shapeOrder(order) });
  } catch (err) {
    console.error('rateOrder failed:', err.message);
    return res.status(500).json({ success: false, message: 'Could not save the rating' });
  }
};

module.exports = {
  rateOrder,
  createOrder,
  getMyOrders,
  getSellingOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
};
