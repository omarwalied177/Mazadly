const mongoose = require('mongoose');
const Ad = require('../models/Ad');
const Bid = require('../models/Bid');
const Notification = require('../models/Notification');

const parseNumber = (value) => {
  if (value == null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const normalizeAdPayload = (body) => {
  const payload = { ...body };

  if (typeof payload.images === 'string') {
    payload.images = payload.images ? [payload.images] : [];
  }

  if (typeof payload.escrowOptIn === 'string') {
    payload.escrowOptIn = payload.escrowOptIn === 'true';
  }

  payload.fixedPrice = parseNumber(payload.fixedPrice);
  payload.startingBid = parseNumber(payload.startingBid);
  payload.bidIncrement = parseNumber(payload.bidIncrement);
  payload.sellerRating = parseNumber(payload.sellerRating);
  payload.watchers = parseNumber(payload.watchers);

  if (payload.auctionEndDate) {
    payload.auctionEndDate = new Date(payload.auctionEndDate);
  }

  if (payload.listingType === 'auction' && payload.startingBid != null) {
    payload.currentBid = payload.startingBid;
    payload.bidsCount = 0;
  }

  return payload;
};

const createAd = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authorized' });
  }
  try {
    const payload = normalizeAdPayload(req.body);
    payload.createdBy = req.user._id;
    if (!payload.sellerName) payload.sellerName = req.user.name;

    // If files were uploaded, use their Cloudinary URLs
    if (req.files && req.files.length > 0) {
      payload.images = req.files.map(f => f.path); // Cloudinary returns URL in f.path
    }

    const newAd = new Ad(payload);
    const savedAd = await newAd.save();
    res.status(201).json({ success: true, data: savedAd });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORTS = {
  ending: { listingType: 1, auctionEndDate: 1, createdAt: -1 },
  newest: { createdAt: -1 },
  'price-asc': { currentBid: 1, fixedPrice: 1, createdAt: -1 },
  'price-desc': { currentBid: -1, fixedPrice: -1, createdAt: -1 },
};

// Public listing feed: active items only, auctions that have already closed are
// hidden unless the caller asks for them by id (getAdById) or passes includeEnded.
const getAds = async (req, res) => {
  try {
    const { category, listingType, q, sort = 'newest', includeEnded, page = 1, limit = 20 } = req.query;

    const conditions = [{ status: 'active' }];

    if (category && category !== 'All categories') {
      conditions.push({ category });
    }

    if (listingType === 'auction' || listingType === 'fixed') {
      conditions.push({ listingType });
    }

    const search = typeof q === 'string' ? q.trim().slice(0, 80) : '';
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      conditions.push({ $or: [{ title: pattern }, { description: pattern }, { category: pattern }] });
    }

    if (includeEnded !== 'true') {
      conditions.push({
        $or: [{ listingType: 'fixed' }, { auctionEndDate: { $gt: new Date() } }],
      });
    }

    const query = { $and: conditions };
    const perPage = Math.min(Math.max(Number(limit) || 20, 1), 60);
    const currentPage = Math.max(Number(page) || 1, 1);
    const skip = (currentPage - 1) * perPage;

    const total = await Ad.countDocuments(query);
    const ads = await Ad.find(query)
      .sort(SORTS[sort] || SORTS.newest)
      .skip(skip)
      .limit(perPage);

    res.status(200).json({
      success: true,
      count: ads.length,
      total,
      page: currentPage,
      pages: Math.ceil(total / perPage) || 1,
      data: ads,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getAdById = async (req, res) => {
  try {
    // A malformed id is a missing listing, not a server error.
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
      payload.winner = topBid
        ? { name: topBid.bidderName || 'Bidder', amount: topBid.amount }
        : null;
    } else {
      payload.ended = false;
      payload.winner = null;
    }

    res.status(200).json({ success: true, data: payload });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const placeBid = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authorized' });
  }
  try {
    const amount = parseNumber(req.body.amount);
    const bidderName = req.body.bidderName?.trim() || req.user.name || 'Anonymous Bidder';

    if (amount == null) {
      return res.status(400).json({ success: false, message: 'A valid bid amount is required.' });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    const ad = await Ad.findById(req.params.id);
    if (!ad) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    // A seller cannot bid on their own listing: that would let them fake demand
    // and run the price up on their own item.
    if (ad.createdBy && ad.createdBy.toString() === req.user._id.toString()) {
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

    const increment = ad.bidIncrement || 1;
    const minimumBid = (ad.currentBid ?? ad.startingBid ?? 0) + increment;

    if (amount < minimumBid) {
      return res.status(400).json({
        success: false,
        message: `Your bid must be at least $${minimumBid}.`,
      });
    }

    const bid = await Bid.create({
      ad: ad._id,
      amount,
      bidderName,
      createdBy: req.user._id,
    });

    ad.currentBid = amount;
    ad.bidsCount = (ad.bidsCount || 0) + 1;
    await ad.save();
    // Notify the bidder
    await Notification.create({
      userId: req.user._id,
      text: `Your bid of $${amount} on "${ad.title}" was placed successfully`,
      type: 'info',
      adId: ad._id,
    });

    // Notify the ad owner (if different from bidder)
    if (ad.createdBy && ad.createdBy.toString() !== req.user._id.toString()) {
      await Notification.create({
        userId: ad.createdBy,
        text: `New bid of $${amount} placed on your listing "${ad.title}"`,
        type: 'info',
        adId: ad._id,
      });
    }
    res.status(201).json({ success: true, data: { bid, ad } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { createAd, getAds, getAdById, placeBid };
