const mongoose = require('mongoose');
const Ad = require('../models/Ad');
const Bid = require('../models/Bid');
const Notification = require('../models/Notification');
const { adInput, asNumber, asString } = require('../policies/input');
const { canManageAd, canBidOnAd } = require('../policies/access');
const { recordAudit } = require('../utils/audit');
const { canBuyFixed } = require('../policies/orders');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORTS = {
  ending: { listingType: 1, auctionEndDate: 1, createdAt: -1 },
  newest: { createdAt: -1 },
  'price-asc': { currentBid: 1, fixedPrice: 1, createdAt: -1 },
  'price-desc': { currentBid: -1, fixedPrice: -1, createdAt: -1 },
};

// ─── Create ─────────────────────────────────────────────────────────────────

const createAd = async (req, res) => {
  try {
    const { value, error } = adInput(req.body);
    if (error) return res.status(400).json({ success: false, message: error });

    const payload = { ...value, createdBy: req.user._id, sellerName: req.user.name };

    // Multipart uploads arrive as files, not as body fields.
    if (req.files && req.files.length > 0) {
      payload.images = req.files.map((file) => file.path);
    }

    const savedAd = await new Ad(payload).save();
    await recordAudit(req, {
      action: 'ad.created', targetType: 'Ad', targetId: savedAd._id, after: { listingType: savedAd.listingType },
    });
    return res.status(201).json({ success: true, data: savedAd });
  } catch (validationError) {
    return res.status(400).json({ success: false, message: validationError.message });
  }
};

// ─── Read ───────────────────────────────────────────────────────────────────

// Public listing feed: active items only, auctions that have already closed are
// hidden unless the caller asks for them by id (getAdById) or passes includeEnded.
const getAds = async (req, res) => {
  try {
    const category = asString(req.query.category, 60);
    const listingType = asString(req.query.listingType, 20);
    const sort = asString(req.query.sort, 20);
    const q = asString(req.query.q, 80);
    const includeEnded = asString(req.query.includeEnded, 10);
    const limit = asNumber(req.query.limit);
    const page = asNumber(req.query.page);

    const conditions = [{ status: 'active' }];

    if (category && category !== 'All categories') conditions.push({ category });
    if (listingType === 'auction' || listingType === 'fixed') conditions.push({ listingType });

    if (q) {
      const pattern = new RegExp(escapeRegex(q), 'i');
      conditions.push({ $or: [{ title: pattern }, { description: pattern }, { category: pattern }] });
    }

    if (includeEnded !== 'true') {
      conditions.push({
        $or: [{ listingType: 'fixed' }, { auctionEndDate: { $gt: new Date() } }],
      });
    }

    const query = { $and: conditions };
    const perPage = Math.min(Math.max(limit || 20, 1), 60);
    const currentPage = Math.max(page || 1, 1);

    const total = await Ad.countDocuments(query);
    const ads = await Ad.find(query)
      .sort(SORTS[sort] || SORTS.newest)
      .skip((currentPage - 1) * perPage)
      .limit(perPage);

    return res.status(200).json({
      success: true,
      count: ads.length,
      total,
      page: currentPage,
      pages: Math.ceil(total / perPage) || 1,
      data: ads,
    });
  } catch (error) {
    console.error('getAds failed:', error.message);
    return res.status(500).json({ success: false, message: 'Could not load the listings' });
  }
};

const getAdById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Ad not found' });
    }
    const ad = await Ad.findById(req.params.id);
    if (!ad) return res.status(404).json({ success: false, message: 'Ad not found' });

    // Who posted it decides whether a buyer can message anyone, so the id is
    // published (never the email). An ended auction also names its winner.
    const payload = ad.toObject();
    payload.sellerId = ad.createdBy ? String(ad.createdBy) : null;

    if (ad.listingType === 'auction' && ad.auctionEndDate && new Date(ad.auctionEndDate) <= new Date()) {
      const topBid = await Bid.findOne({ ad: ad._id }).sort({ amount: -1, createdAt: 1 });
      payload.ended = true;
      payload.winner = topBid ? { name: topBid.bidderName || 'Bidder', amount: topBid.amount } : null;
      // Whether this particular caller is the one who may order it. The id of
      // the winner is not published, only the answer for the caller.
      payload.youWon = Boolean(
        req.user && topBid && topBid.createdBy
        && String(topBid.createdBy) === String(req.user._id),
      );
    } else {
      payload.ended = false;
      payload.winner = null;
      payload.youWon = false;
    }

    // The same rule the order endpoint applies, so the page can show the right
    // control without re-implementing the check in the browser.
    payload.canBuy = canBuyFixed(req.user, ad);

    return res.status(200).json({ success: true, data: payload });
  } catch (error) {
    console.error('getAdById failed:', error.message);
    return res.status(500).json({ success: false, message: 'Could not load the listing' });
  }
};

// ─── Bid ────────────────────────────────────────────────────────────────────

const placeBid = async (req, res) => {
  try {
    const amount = asNumber((req.body || {}).amount);
    if (amount == null || amount <= 0) {
      return res.status(400).json({ success: false, message: 'A valid bid amount is required.' });
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    const ad = await Ad.findById(req.params.id);
    if (!ad) return res.status(404).json({ success: false, message: 'Item not found' });

    if (!canBidOnAd(req.user, ad)) {
      return res.status(400).json({ success: false, message: 'You cannot bid on your own listing.' });
    }
    if (ad.listingType !== 'auction') {
      return res.status(400).json({ success: false, message: 'This listing is not an auction.' });
    }
    if (ad.status !== 'active') {
      return res.status(400).json({ success: false, message: 'This item is no longer active.' });
    }
    if (ad.auctionEndDate && ad.auctionEndDate <= new Date()) {
      return res.status(400).json({ success: false, message: 'This auction has ended.' });
    }

    const bidderName = asString((req.body || {}).bidderName, 80) || req.user.name || 'Anonymous Bidder';

    // The price check and the write are one atomic operation. Two bids landing
    // in the same millisecond used to both read the old price and both pass.
    const minimum = {
      $add: [
        { $ifNull: ['$currentBid', { $ifNull: ['$startingBid', 0] }] },
        { $ifNull: ['$bidIncrement', 1] },
      ],
    };

    const updated = await Ad.findOneAndUpdate(
      {
        _id: ad._id,
        listingType: 'auction',
        status: 'active',
        auctionEndDate: { $gt: new Date() },
        $expr: { $lte: [minimum, amount] },
      },
      { $set: { currentBid: amount }, $inc: { bidsCount: 1 } },
      { returnDocument: 'after' },
    );

    if (!updated) {
      const current = ad.currentBid ?? ad.startingBid ?? 0;
      const floor = current + (ad.bidIncrement || 1);
      return res.status(409).json({
        success: false,
        message: `Your bid must be at least $${floor}. Another bid may have landed first.`,
      });
    }

    let bid;
    try {
      bid = await Bid.create({ ad: ad._id, amount, bidderName, createdBy: req.user._id });
    } catch (bidError) {
      // Put the listing back rather than leave a price with no bid behind it.
      await Ad.updateOne({ _id: ad._id }, { $set: { currentBid: ad.currentBid }, $inc: { bidsCount: -1 } });
      throw bidError;
    }

    await Notification.create({
      userId: req.user._id,
      text: `Your bid of $${amount} on "${updated.title}" was placed successfully`,
      type: 'info',
      adId: ad._id,
    });
    if (updated.createdBy && updated.createdBy.toString() !== req.user._id.toString()) {
      await Notification.create({
        userId: updated.createdBy,
        text: `New bid of $${amount} placed on your listing "${updated.title}"`,
        type: 'info',
        adId: ad._id,
      });
    }

    await recordAudit(req, {
      action: 'bid.placed',
      targetType: 'Ad',
      targetId: ad._id,
      before: { currentBid: ad.currentBid ?? ad.startingBid },
      after: { currentBid: amount },
    });

    return res.status(201).json({ success: true, data: { bid, ad: updated } });
  } catch (error) {
    console.error('placeBid failed:', error.message);
    return res.status(500).json({ success: false, message: 'Could not place the bid' });
  }
};

// ─── Withdraw ───────────────────────────────────────────────────────────────

// A seller can take down their own listing. Once someone has bid it stays up:
// deleting it would erase a bid someone is relying on.
const deleteAd = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Ad not found' });
    }
    const ad = await Ad.findById(req.params.id);
    if (!ad) return res.status(404).json({ success: false, message: 'Ad not found' });

    if (!canManageAd(req.user, ad)) {
      return res.status(403).json({ success: false, message: 'This listing is not yours' });
    }
    if ((ad.bidsCount || 0) > 0) {
      return res.status(409).json({
        success: false,
        message: 'This listing has bids, so it cannot be deleted',
      });
    }

    await ad.deleteOne();
    await recordAudit(req, {
      action: 'ad.deleted', targetType: 'Ad', targetId: ad._id, before: { title: ad.title },
    });
    return res.status(200).json({ success: true, message: 'Listing deleted' });
  } catch (error) {
    console.error('deleteAd failed:', error.message);
    return res.status(500).json({ success: false, message: 'Could not delete the listing' });
  }
};

module.exports = {
  createAd, getAds, getAdById, placeBid, deleteAd,
};
