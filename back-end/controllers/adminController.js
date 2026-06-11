const Ad = require('../models/Ad');
const Bid = require('../models/Bid');
const Request = require('../models/Request');
const User = require('../models/User');

// ─── ADS ──────────────────────────────────────────────────────────────────────

const getAllAds = async (req, res) => {
  try {
    const ads = await Ad.find().populate('createdBy', 'name email').sort({ createdAt: -1 });
    res.json({ success: true, count: ads.length, data: ads });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateAd = async (req, res) => {
  try {
    const ad = await Ad.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!ad) return res.status(404).json({ success: false, message: 'Ad not found' });
    res.json({ success: true, data: ad });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

const deleteAd = async (req, res) => {
  try {
    const ad = await Ad.findByIdAndDelete(req.params.id);
    if (!ad) return res.status(404).json({ success: false, message: 'Ad not found' });
    // Also remove related bids
    await Bid.deleteMany({ ad: req.params.id });
    res.json({ success: true, message: 'Ad and related bids deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── BIDS ─────────────────────────────────────────────────────────────────────

const getAllBids = async (req, res) => {
  try {
    const bids = await Bid.find()
      .populate('ad', 'title category status')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: bids.length, data: bids });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const deleteBid = async (req, res) => {
  try {
    const bid = await Bid.findByIdAndDelete(req.params.id);
    if (!bid) return res.status(404).json({ success: false, message: 'Bid not found' });
    res.json({ success: true, message: 'Bid deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── REQUESTS ─────────────────────────────────────────────────────────────────

const getAllRequests = async (req, res) => {
  try {
    const requests = await Request.find()
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: requests.length, data: requests });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateRequest = async (req, res) => {
  try {
    const request = await Request.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    res.json({ success: true, data: request });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

const deleteRequest = async (req, res) => {
  try {
    const request = await Request.findByIdAndDelete(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    res.json({ success: true, message: 'Request deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── USERS ────────────────────────────────────────────────────────────────────

const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateUser = async (req, res) => {
  try {
    const { name, email, role, isActive } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, role, isActive },
      { new: true, runValidators: true }
    ).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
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
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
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
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getAllAds, updateAd, deleteAd,
  getAllBids, deleteBid,
  getAllRequests, updateRequest, deleteRequest,
  getAllUsers, updateUser, deleteUser,
  getStats,
};
