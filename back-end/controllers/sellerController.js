const mongoose = require('mongoose');
const User = require('../models/User');
const Ad = require('../models/Ad');
const Order = require('../models/Order');

// What anyone may know about a seller before they deal with them.
//
// This is the trust page: a stranger is about to send money to this account, so
// they get the name, when the account was made, how many sales it has actually
// finished, and what it has for sale. They do not get the email address, the
// orders, or anything the seller has not put on a listing.
const getSeller = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Seller not found' });
    }

    const user = await User.findById(req.params.id).select('name createdAt isActive');
    if (!user || !user.isActive) {
      return res.status(404).json({ success: false, message: 'Seller not found' });
    }

    const [listings, activeCount, completedSales, rating] = await Promise.all([
      Ad.find({ createdBy: user._id, status: 'active' })
        .sort({ createdAt: -1 })
        .limit(12),
      Ad.countDocuments({ createdBy: user._id, status: 'active' }),
      // Only orders the buyer has confirmed as received count as a finished
      // sale. An order that was paid but never arrived is not a sale.
      Order.countDocuments({ seller: user._id, status: 'received' }),
      // Only ratings on orders that actually finished. A one-star review of a
      // deal that fell through is not a review of the seller.
      Order.aggregate([
        { $match: { seller: user._id, status: 'received', 'rating.score': { $gte: 1 } } },
        { $group: { _id: null, average: { $avg: '$rating.score' }, count: { $sum: 1 } } },
      ]),
    ]);

    const ratingSummary = rating.length > 0
      ? { average: Math.round(rating[0].average * 10) / 10, count: rating[0].count }
      : { average: null, count: 0 };

    return res.status(200).json({
      success: true,
      data: {
        _id: String(user._id),
        name: user.name,
        memberSince: user.createdAt,
        activeListings: activeCount,
        completedSales,
        rating: ratingSummary,
        listings,
      },
    });
  } catch (error) {
    console.error('getSeller failed:', error.message);
    return res.status(500).json({ success: false, message: 'Could not load that seller' });
  }
};

module.exports = { getSeller };
