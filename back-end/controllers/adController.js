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

const getAds = async (req, res) => {
  try {
    const { category, listingType, page = 1, limit = 20 } = req.query;
    const query = { status: 'active' };

    if (category) query.category = category;
    if (listingType) query.listingType = listingType;

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Ad.countDocuments(query);
    const ads = await Ad.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: ads.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: ads,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getAdById = async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);
    if (!ad) return res.status(404).json({ success: false, message: 'Ad not found' });
    res.status(200).json({ success: true, data: ad });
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

    const ad = await Ad.findById(req.params.id);
    if (!ad) {
      return res.status(404).json({ success: false, message: 'Item not found' });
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
