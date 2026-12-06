const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createRequest,
  getRequests,
  getMyRequests,
  getRequestById,
  updateRequest,
  deleteRequest,
  offerOnRequest,
  acceptOffer,
  rejectOffer,
} = require('../controllers/requestController');

router.route('/')
  .get(getRequests)
  .post(protect, createRequest);

// Declared before /:id so "mine" is not read as an id.
router.get('/mine', protect, getMyRequests);

router.route('/:id')
  .get(getRequestById)
  .put(protect, updateRequest)
  .delete(protect, deleteRequest);

router.post('/:id/offers', protect, offerOnRequest);
router.put('/:id/offers/:offerId/accept', protect, acceptOffer);
router.put('/:id/offers/:offerId/reject', protect, rejectOffer);

module.exports = router;
