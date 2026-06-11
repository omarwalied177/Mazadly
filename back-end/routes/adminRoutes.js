const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const {
  getAllAds, updateAd, deleteAd,
  getAllBids, deleteBid,
  getAllRequests, updateRequest, deleteRequest,
  getAllUsers, updateUser, deleteUser,
  getStats,
} = require('../controllers/adminController');

// All admin routes require auth + admin role
router.use(protect, adminOnly);

router.get('/stats', getStats);

// Ads
router.get('/ads', getAllAds);
router.put('/ads/:id', updateAd);
router.delete('/ads/:id', deleteAd);

// Bids
router.get('/bids', getAllBids);
router.delete('/bids/:id', deleteBid);

// Requests
router.get('/requests', getAllRequests);
router.put('/requests/:id', updateRequest);
router.delete('/requests/:id', deleteRequest);

// Users
router.get('/users', getAllUsers);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

module.exports = router;
