const express = require('express');
const router = express.Router();
const { protect, optionalProtect } = require('../middleware/auth');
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

// The board is public. A valid token adds the offer list to the request's own
// owner; without one the offers are only ever a count.
router.route('/')
  .get(optionalProtect, getRequests)
  .post(protect, createRequest);

// Declared before /:id so "mine" is not read as an id.
router.get('/mine', protect, getMyRequests);

router.route('/:id')
  .get(optionalProtect, getRequestById)
  .put(protect, updateRequest)
  .delete(protect, deleteRequest);

router.post('/:id/offers', protect, offerOnRequest);
router.put('/:id/offers/:offerId/accept', protect, acceptOffer);
router.put('/:id/offers/:offerId/reject', protect, rejectOffer);

module.exports = router;
