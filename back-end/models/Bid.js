const mongoose = require('mongoose');

const bidSchema = new mongoose.Schema({
  ad: { type: mongoose.Schema.Types.ObjectId, ref: 'Ad', required: true },
  amount: { type: Number, required: true },
  bidderName: { type: String, default: 'Anonymous Bidder', trim: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, {
  timestamps: true,
});

const Bid = mongoose.model('Bid', bidSchema);

module.exports = Bid;
