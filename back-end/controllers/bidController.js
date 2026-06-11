const Bid = require('../models/Bid');
const Ad = require('../models/Ad');

const getMyBids = async (req, res) => {
  try {
    // Support lookup by userId (ObjectId) OR legacy bidderName string
    const { userId, bidderName } = req.query;

    let bids;
    if (userId) {
      bids = await Bid.find({ createdBy: userId })
        .populate('ad', 'title images category currentBid startingBid auctionEndDate status listingType bidIncrement')
        .sort({ createdAt: -1 });
    } else if (bidderName) {
      bids = await Bid.find({ bidderName })
        .populate('ad', 'title images category currentBid startingBid auctionEndDate status listingType bidIncrement')
        .sort({ createdAt: -1 });
    } else {
      return res.status(400).json({ success: false, message: 'userId or bidderName is required' });
    }

    const enriched = bids.map(bid => {
      const ad = bid.ad;
      if (!ad) return null;
      const isWinning = ad.currentBid === bid.amount;
      const now = Date.now();
      const endMs = ad.auctionEndDate ? new Date(ad.auctionEndDate).getTime() - now : 0;
      const totalSec = Math.max(Math.floor(endMs / 1000), 0);
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      const timeLeft = h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${s}s` : 'Ended';

      return {
        id: bid._id,
        adId: ad._id,
        title: ad.title,
        image: (ad.images && ad.images[0]) || 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=600',
        myBid: bid.amount,
        currentBid: ad.currentBid ?? ad.startingBid ?? 0,
        isWinning,
        timeLeft,
        auctionEndDate: ad.auctionEndDate,
        status: ad.status,
      };
    }).filter(Boolean);

    res.json({ success: true, data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getMyBids };
