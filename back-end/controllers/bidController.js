const Bid = require('../models/Bid');

const getMyBids = async (req, res) => {
  try {
    // The signed-in user comes from the verified token, never from the query string.
    const bids = await Bid.find({ createdBy: req.user._id })
      .populate('ad', 'title images category currentBid startingBid auctionEndDate status listingType bidIncrement')
      .sort({ createdAt: -1 });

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
    res.status(500).json({ success: false, message: 'Could not load your bids' });
  }
};

module.exports = { getMyBids };
