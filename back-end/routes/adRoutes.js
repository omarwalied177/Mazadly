const express = require('express');
const router = express.Router();
const {
  createAd, getAds, getAdById, placeBid, deleteAd,
} = require('../controllers/adController');
const { protect, optionalProtect } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');

router.route('/')
  .get(getAds)
  .post(protect, upload.array('images', 5), createAd);

router.post('/:id/bids', protect, placeBid);

router.route('/:id')
  .get(optionalProtect, getAdById)
  .delete(protect, deleteAd);

module.exports = router;
