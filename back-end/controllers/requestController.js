const Request = require('../models/Request');
const Notification = require('../models/Notification');
const { requestInput, asString, asNumber, asText } = require('../policies/input');
const {
  canManageRequest, canRespondToOffers, canOfferOnRequest, canSeeOffers,
} = require('../policies/access');
const { recordAudit } = require('../utils/audit');

// ─── Helpers ────────────────────────────────────────────────────────────────

// The offer list is commercial data between the buyer and the sellers. The
// buyer sees it; everyone else gets the count and nothing else.
const shapeRequest = (request, viewer) => {
  const plain = typeof request.toObject === 'function' ? request.toObject() : { ...request };
  const offers = Array.isArray(plain.offers) ? plain.offers : [];
  plain.offersCount = offers.length;
  if (canSeeOffers(viewer, request)) {
    plain.offers = offers;
  } else {
    delete plain.offers;
  }
  return plain;
};

// ─── Create Request ──────────────────────────────────────────────────────────

const createRequest = async (req, res) => {
  try {
    const { value, error } = requestInput(req.body);
    if (error) return res.status(400).json({ success: false, message: error });

    const savedRequest = await new Request({ ...value, createdBy: req.user._id }).save();
    await recordAudit(req, {
      action: 'request.created', targetType: 'Request', targetId: savedRequest._id,
    });
    return res.status(201).json({ success: true, data: savedRequest });
  } catch (validationError) {
    return res.status(400).json({ success: false, message: validationError.message });
  }
};

// ─── Get All Requests ────────────────────────────────────────────────────────

const getRequests = async (req, res) => {
  try {
    const category = asString(req.query.category, 60);
    const limit = asNumber(req.query.limit);
    const page = asNumber(req.query.page);

    // Public feed: active requests only. A user's own requests live at /requests/mine.
    const query = { status: 'active' };
    if (category) query.category = category;

    const perPage = Math.min(Math.max(limit || 20, 1), 60);
    const currentPage = Math.max(page || 1, 1);

    const total = await Request.countDocuments(query);
    const requests = await Request.find(query)
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * perPage)
      .limit(perPage);

    return res.status(200).json({
      success: true,
      count: requests.length,
      total,
      page: currentPage,
      pages: Math.ceil(total / perPage) || 1,
      data: requests.map((request) => shapeRequest(request, req.user)),
    });
  } catch (error) {
    console.error('getRequests failed:', error.message);
    return res.status(500).json({ success: false, message: 'Could not load the requests' });
  }
};

// ─── Get My Requests ─────────────────────────────────────────────────────────

const getMyRequests = async (req, res) => {
  try {
    const limit = asNumber(req.query.limit);
    const requests = await Request.find({ createdBy: req.user._id })
      .sort({ createdAt: -1 })
      .limit(Math.min(limit || 50, 100));

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests.map((request) => shapeRequest(request, req.user)),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not load your requests' });
  }
};

// ─── Get Request By ID ───────────────────────────────────────────────────────

const getRequestById = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    return res.status(200).json({ success: true, data: shapeRequest(request, req.user) });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not load the request' });
  }
};

// ─── Update Request ──────────────────────────────────────────────────────────

const updateRequest = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });

    if (!canManageRequest(req.user, request)) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this request' });
    }
    if (request.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Only active requests can be updated' });
    }

    const { value, error } = requestInput(req.body);
    if (error) return res.status(400).json({ success: false, message: error });

    const before = { title: request.title, maxBudget: request.maxBudget };
    Object.entries(value).forEach(([field, fieldValue]) => {
      if (fieldValue !== undefined) request[field] = fieldValue;
    });

    const updated = await request.save();
    await recordAudit(req, {
      action: 'request.updated',
      targetType: 'Request',
      targetId: request._id,
      before,
      after: { title: updated.title, maxBudget: updated.maxBudget },
    });
    return res.status(200).json({ success: true, data: shapeRequest(updated, req.user) });
  } catch (validationError) {
    return res.status(400).json({ success: false, message: validationError.message });
  }
};

// ─── Delete Request ──────────────────────────────────────────────────────────

const deleteRequest = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });

    if (!canManageRequest(req.user, request)) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this request' });
    }

    await request.deleteOne();
    await recordAudit(req, {
      action: 'request.deleted', targetType: 'Request', targetId: request._id, before: { title: request.title },
    });
    return res.status(200).json({ success: true, message: 'Request deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not delete the request' });
  }
};

// ─── Offer on Request ────────────────────────────────────────────────────────

const offerOnRequest = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });

    if (request.status !== 'active') {
      return res.status(400).json({ success: false, message: 'This request is no longer active' });
    }
    if (!request.createdBy) {
      return res.status(400).json({ success: false, message: 'This request has no owner assigned' });
    }
    if (!canOfferOnRequest(req.user, request)) {
      return res.status(400).json({ success: false, message: 'You cannot offer on your own request' });
    }

    const price = asNumber((req.body || {}).price);
    if (price == null || price <= 0) {
      return res.status(400).json({ success: false, message: 'A valid price is required' });
    }
    const parsedNote = asText((req.body || {}).note, 500, 'The note');
    if (parsedNote.error) return res.status(400).json({ success: false, message: parsedNote.error });
    const note = parsedNote.value || '';

    request.offers.push({ createdBy: req.user._id, sellerName: req.user.name, price, note });
    request.offersCount = request.offers.length;
    await request.save();

    const newOffer = request.offers[request.offers.length - 1];
    await Notification.create({
      userId: request.createdBy,
      text: `New offer of $${price} submitted on your request "${request.title}"`,
      type: 'info',
    });
    await recordAudit(req, {
      action: 'offer.created', targetType: 'Request', targetId: request._id, after: { price },
    });

    return res.status(201).json({ success: true, data: newOffer });
  } catch (validationError) {
    return res.status(400).json({ success: false, message: validationError.message });
  }
};

// ─── Accept Offer ────────────────────────────────────────────────────────────

const acceptOffer = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });

    if (!canRespondToOffers(req.user, request)) {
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

    request.offers.forEach((entry) => {
      entry.status = entry._id.toString() === req.params.offerId ? 'accepted' : 'rejected';
    });
    request.status = 'fulfilled';
    await request.save();

    await Notification.create({
      userId: offer.createdBy,
      text: `Congratulations! Your offer on "${request.title}" was accepted`,
      type: 'success',
    });
    for (const other of request.offers) {
      if (other._id.toString() !== req.params.offerId && other.createdBy) {
        await Notification.create({
          userId: other.createdBy,
          text: `Another offer was accepted on "${request.title}"`,
          type: 'warning',
        });
      }
    }

    await recordAudit(req, {
      action: 'offer.accepted',
      targetType: 'Request',
      targetId: request._id,
      before: { status: 'active' },
      after: { status: 'fulfilled', offerId: String(offer._id), price: offer.price },
    });
    return res.status(200).json({ success: true, data: offer });
  } catch (error) {
    return res.status(400).json({ success: false, message: 'Could not accept the offer' });
  }
};

// ─── Reject Offer ────────────────────────────────────────────────────────────

const rejectOffer = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });

    if (!canRespondToOffers(req.user, request)) {
      return res.status(403).json({ success: false, message: 'Only the request owner can reject offers' });
    }

    const offer = request.offers.id(req.params.offerId);
    if (!offer) return res.status(404).json({ success: false, message: 'Offer not found' });
    if (offer.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'This offer has already been responded to' });
    }

    offer.status = 'rejected';
    await request.save();
    await recordAudit(req, {
      action: 'offer.rejected',
      targetType: 'Request',
      targetId: request._id,
      after: { offerId: String(offer._id) },
    });
    return res.status(200).json({ success: true, data: offer });
  } catch (error) {
    return res.status(400).json({ success: false, message: 'Could not reject the offer' });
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
