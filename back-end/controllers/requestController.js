const Request = require('../models/Request');
const Notification = require('../models/Notification');

// ─── Helpers ────────────────────────────────────────────────────────────────

const parseNumber = (value) => {
  if (value == null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const normalizeRequestPayload = (body) => ({
  ...body,
  minBudget: parseNumber(body.minBudget),
  maxBudget: parseNumber(body.maxBudget),
});

// Offer counts come from the offers actually stored on the request, so a request
// can never show offers that do not exist.
const withOfferCount = (request) => {
  const plain = typeof request.toObject === 'function' ? request.toObject() : { ...request };
  plain.offersCount = Array.isArray(plain.offers) ? plain.offers.length : 0;
  return plain;
};

// ─── Create Request ──────────────────────────────────────────────────────────

const createRequest = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authorized' });
  }
  try {
    const requestData = normalizeRequestPayload(req.body);
    requestData.createdBy = req.user._id;
    const newRequest = new Request(requestData);
    const savedRequest = await newRequest.save();
    res.status(201).json({ success: true, data: savedRequest });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// ─── Get All Requests ────────────────────────────────────────────────────────

const getRequests = async (req, res) => {
  try {
    const { category, page = 1, limit = 20 } = req.query;
    // Public feed: active requests only. A user's own requests live at /requests/mine.
    const query = { status: 'active' };

    if (category) query.category = category;

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Request.countDocuments(query);
    const requests = await Request.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: requests.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: requests.map(withOfferCount),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Get My Requests ─────────────────────────────────────────────────────

const getMyRequests = async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    const requests = await Request.find({ createdBy: req.user._id })
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 50, 100));

    res.status(200).json({ success: true, count: requests.length, data: requests.map(withOfferCount) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Could not load your requests' });
  }
};

// ─── Get Request By ID ───────────────────────────────────────────────────────

const getRequestById = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    res.status(200).json({ success: true, data: withOfferCount(request) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Update Request ──────────────────────────────────────────────────────────

const updateRequest = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authorized' });
  }
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });

    // Only the owner can update
    if (request.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this request' });
    }

    if (request.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Only active requests can be updated' });
    }

    const allowed = ['title', 'category', 'specs', 'minBudget', 'maxBudget', 'currency', 'urgency', 'referenceImage', 'visibility'];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        request[field] = field === 'minBudget' || field === 'maxBudget'
          ? parseNumber(req.body[field])
          : req.body[field];
      }
    });

    const updated = await request.save();
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// ─── Delete Request ──────────────────────────────────────────────────────────

const deleteRequest = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authorized' });
  }
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });

    // Only the owner (or admin) can delete
    if (request.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this request' });
    }

    await request.deleteOne();
    res.status(200).json({ success: true, message: 'Request deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Offer on Request ────────────────────────────────────────────────────────

const offerOnRequest = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authorized' });
  }
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });

    if (request.status !== 'active') {
      return res.status(400).json({ success: false, message: 'This request is no longer active' });
    }
    if (!request.createdBy) {
      return res.status(400).json({
        success: false,
        message: 'This request has no owner assigned'
      });
    }
    if (
      request.createdBy &&
      request.createdBy.toString() === req.user._id.toString()
    ) {
      return res.status(400).json({
        success: false,
        message: 'You cannot offer on your own request'
      });
    }
    const price = parseNumber(req.body.price);
    if (price == null || price <= 0) {
      return res.status(400).json({ success: false, message: 'A valid price is required' });
    }

    const offer = {
      createdBy: req.user._id,
      sellerName: req.user.name,
      price,
      note: req.body.note || '',
    };

    request.offers.push(offer);
    request.offersCount = request.offers.length;
    await request.save();

    const newOffer = request.offers[request.offers.length - 1];
    // Notify the request owner about the new offer
    await Notification.create({
      userId: request.createdBy,
      text: `New offer of $${price} submitted on your request "${request.title}"`,
      type: 'info',
    });

    res.status(201).json({ success: true, data: newOffer });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// ─── Accept Offer ────────────────────────────────────────────────────────────

const acceptOffer = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authorized' });
  }
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });

    // Only the request owner can accept
    if (request.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the request owner can accept offers' });
    }

    if (request.status !== 'active') {
      return res.status(400).json({ success: false, message: 'This request is no longer active' });
    }

    const offer = request.offers.id(req.params.offerId);
    if (!offer) return res.status(404).json({ success: false, message: 'Offer not found' });

    if (offer.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'This offer has already been responded to' });
    }

    // Accept the chosen offer, reject all others
    request.offers.forEach((o) => {
      o.status = o._id.toString() === req.params.offerId ? 'accepted' : 'rejected';
    });
    request.status = 'fulfilled';

    await request.save();
    // Notify the winning seller
    await Notification.create({
      userId: offer.createdBy,
      text: `Congratulations! Your offer on "${request.title}" was accepted`,
      type: 'success',
    });

    // Notify all rejected sellers
    for (const o of request.offers) {
      if (o._id.toString() !== req.params.offerId && o.createdBy) {
        await Notification.create({
          userId: o.createdBy,
          text: `Another offer was accepted on "${request.title}"`,
          type: 'warning',
        });
      }
    }
    res.status(200).json({ success: true, data: offer });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// ─── Reject Offer ────────────────────────────────────────────────────────────

const rejectOffer = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authorized' });
  }
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });

    // Only the request owner can reject
    if (request.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the request owner can reject offers' });
    }

    const offer = request.offers.id(req.params.offerId);
    if (!offer) return res.status(404).json({ success: false, message: 'Offer not found' });

    if (offer.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'This offer has already been responded to' });
    }

    offer.status = 'rejected';
    await request.save();
    res.status(200).json({ success: true, data: offer });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  createRequest,
  getRequests,
  getMyRequests,
  getRequestById,
  updateRequest,
  deleteRequest,
  offerOnRequest,
  acceptOffer,
  rejectOffer,
};
