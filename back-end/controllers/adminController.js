const Ad = require('../models/Ad');
const Bid = require('../models/Bid');
const Request = require('../models/Request');
const User = require('../models/User');
const { asString, asBoolean } = require('../policies/input');
const { canChangeUser } = require('../policies/access');
const { recordAudit } = require('../utils/audit');

const AD_STATUS = ['active', 'sold', 'expired'];
const REQUEST_STATUS = ['active', 'fulfilled', 'closed'];

const countAdmins = () => User.countDocuments({ role: 'admin' });

// ─── ADS ──────────────────────────────────────────────────────────────────────

const getAllAds = async (req, res) => {
  try {
    const ads = await Ad.find().populate('createdBy', 'name email').sort({ createdAt: -1 }).limit(500);
    res.json({ success: true, count: ads.length, data: ads });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not load the listings' });
  }
};

// Only the fields an admin is meant to change. The body is never spread into
// the update: that would let a request rewrite createdBy, bids or the schema.
const updateAd = async (req, res) => {
  try {
    const body = req.body || {};
    const update = {};
    const status = asString(body.status, 20);
    const title = asString(body.title, 80);
    const description = asString(body.description, 1500);
    const category = asString(body.category, 60);

    if (status) {
      if (!AD_STATUS.includes(status)) {
        return res.status(400).json({ success: false, message: 'Unknown listing status' });
      }
      update.status = status;
    }
    if (title) update.title = title;
    if (description) update.description = description;
    if (category) update.category = category;

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ success: false, message: 'Nothing to update' });
    }

    const before = await Ad.findById(req.params.id).select('status title');
    if (!before) return res.status(404).json({ success: false, message: 'Ad not found' });

    const ad = await Ad.findByIdAndUpdate(req.params.id, update, { returnDocument: 'after', runValidators: true });
    await recordAudit(req, {
      action: 'admin.ad_updated',
      targetType: 'Ad',
      targetId: ad._id,
      before: { status: before.status, title: before.title },
      after: update,
    });
    res.json({ success: true, data: ad });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

const deleteAd = async (req, res) => {
  try {
    const ad = await Ad.findByIdAndDelete(req.params.id);
    if (!ad) return res.status(404).json({ success: false, message: 'Ad not found' });
    await Bid.deleteMany({ ad: req.params.id });
    await recordAudit(req, {
      action: 'admin.ad_deleted', targetType: 'Ad', targetId: ad._id, before: { title: ad.title },
    });
    res.json({ success: true, message: 'Ad and related bids deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not delete the listing' });
  }
};

// ─── BIDS ─────────────────────────────────────────────────────────────────────

const getAllBids = async (req, res) => {
  try {
    const bids = await Bid.find()
      .populate('ad', 'title category status')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(500);
    res.json({ success: true, count: bids.length, data: bids });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not load the bids' });
  }
};

const deleteBid = async (req, res) => {
  try {
    const bid = await Bid.findByIdAndDelete(req.params.id);
    if (!bid) return res.status(404).json({ success: false, message: 'Bid not found' });
    await recordAudit(req, {
      action: 'admin.bid_deleted',
      targetType: 'Bid',
      targetId: bid._id,
      before: { amount: bid.amount, ad: String(bid.ad) },
    });
    res.json({ success: true, message: 'Bid deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not delete the bid' });
  }
};

// ─── REQUESTS ─────────────────────────────────────────────────────────────────

const getAllRequests = async (req, res) => {
  try {
    const requests = await Request.find()
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(500);
    res.json({ success: true, count: requests.length, data: requests });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not load the requests' });
  }
};

const updateRequest = async (req, res) => {
  try {
    const status = asString((req.body || {}).status, 20);
    if (!status) return res.status(400).json({ success: false, message: 'Nothing to update' });
    if (!REQUEST_STATUS.includes(status)) {
      return res.status(400).json({ success: false, message: 'Unknown request status' });
    }

    const before = await Request.findById(req.params.id).select('status');
    if (!before) return res.status(404).json({ success: false, message: 'Request not found' });

    const request = await Request.findByIdAndUpdate(
      req.params.id, { status }, { returnDocument: 'after', runValidators: true },
    );
    await recordAudit(req, {
      action: 'admin.request_updated',
      targetType: 'Request',
      targetId: request._id,
      before: { status: before.status },
      after: { status },
    });
    res.json({ success: true, data: request });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

const deleteRequest = async (req, res) => {
  try {
    const request = await Request.findByIdAndDelete(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    await recordAudit(req, {
      action: 'admin.request_deleted',
      targetType: 'Request',
      targetId: request._id,
      before: { title: request.title },
    });
    res.json({ success: true, message: 'Request deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not delete the request' });
  }
};

// ─── USERS ────────────────────────────────────────────────────────────────────

const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).limit(500);
    res.json({ success: true, count: users.length, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not load the users' });
  }
};

const updateUser = async (req, res) => {
  try {
    const body = req.body || {};
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const adminCount = await countAdmins();
    const nextRole = asString(body.role, 20);
    const nextActive = asBoolean(body.isActive);

    // Refuses to demote or deactivate the last admin, including themselves.
    const wouldLoseAdmin = (nextRole && nextRole !== 'admin' && user.role === 'admin')
      || (nextActive === false && user.role === 'admin');
    if (wouldLoseAdmin && !canChangeUser(req.user, user, adminCount)) {
      return res.status(400).json({ success: false, message: 'This would leave the panel with no admin' });
    }

    const before = { name: user.name, role: user.role, isActive: user.isActive };

    const name = asString(body.name, 80);
    if (name) user.name = name;
    if (nextRole) {
      if (!['user', 'admin'].includes(nextRole)) {
        return res.status(400).json({ success: false, message: 'Unknown role' });
      }
      user.role = nextRole;
    }
    if (nextActive !== undefined) user.isActive = nextActive;
    if (typeof body.email === 'string' && body.email.trim()) {
      user.email = body.email.trim().toLowerCase();
    }

    await user.save();
    await recordAudit(req, {
      action: 'admin.user_updated',
      targetType: 'User',
      targetId: user._id,
      before,
      after: { name: user.name, role: user.role, isActive: user.isActive },
    });
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot delete your own account' });
    }
    const target = await User.findById(req.params.id).select('role');
    if (!target) return res.status(404).json({ success: false, message: 'User not found' });

    const adminCount = await countAdmins();
    if (target.role === 'admin' && adminCount <= 1) {
      return res.status(400).json({ success: false, message: 'This would leave the panel with no admin' });
    }

    await User.findByIdAndDelete(req.params.id);
    await recordAudit(req, {
      action: 'admin.user_deleted', targetType: 'User', targetId: target._id, before: { role: target.role },
    });
    res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not delete the user' });
  }
};

// ─── STATS ────────────────────────────────────────────────────────────────────

const getStats = async (req, res) => {
  try {
    const [totalAds, activeAds, totalBids, totalRequests, totalUsers] = await Promise.all([
      Ad.countDocuments(),
      Ad.countDocuments({ status: 'active' }),
      Bid.countDocuments(),
      Request.countDocuments(),
      User.countDocuments(),
    ]);
    res.json({ success: true, data: { totalAds, activeAds, totalBids, totalRequests, totalUsers } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not load the stats' });
  }
};

module.exports = {
  getAllAds, updateAd, deleteAd,
  getAllBids, deleteBid,
  getAllRequests, updateRequest, deleteRequest,
  getAllUsers, updateUser, deleteUser,
  getStats,
};
