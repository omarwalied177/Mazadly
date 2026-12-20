const mongoose = require('mongoose');

const adSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 80 },
  category: { type: String, required: true },
  description: { type: String, required: true, maxlength: 1500 },
  condition: { type: String, required: true },
  images: [{ type: String }],
  listingType: {
    type: String,
    enum: ['fixed', 'auction'],
    required: true,
  },

  fixedPrice: {
    type: Number,
    validate: {
      validator: function (v) {
        // Required when listingType is 'fixed'
        if (this.listingType === 'fixed') return v != null && v > 0;
        return true;
      },
      message: 'fixedPrice is required and must be greater than 0 for fixed-price listings.',
    },
  },

  startingBid: {
    type: Number,
    validate: {
      validator: function (v) {
        // Required when listingType is 'auction'
        if (this.listingType === 'auction') return v != null && v > 0;
        return true;
      },
      message: 'startingBid is required and must be greater than 0 for auction listings.',
    },
  },

  bidIncrement: {
    type: Number,
    validate: {
      validator: function (v) {
        // Required when listingType is 'auction'
        if (this.listingType === 'auction') return v != null && v > 0;
        return true;
      },
      message: 'bidIncrement is required and must be greater than 0 for auction listings.',
    },
  },

  auctionEndDate: {
    type: Date,
    validate: {
      validator: function (v) {
        // Required when listingType is 'auction'
        if (this.listingType === 'auction') return v != null && v > new Date();
        return true;
      },
      message: 'auctionEndDate is required and must be a future date for auction listings.',
    },
  },

  currentBid: { type: Number },
  bidsCount: { type: Number, default: 0 },
  sellerName: { type: String, default: 'Mazadly Seller', trim: true },
  // Only set when a real rating exists; no default, so nothing is invented.
  sellerRating: { type: Number },
  watchers: { type: Number, default: 0 },
  escrowOptIn: { type: Boolean, default: true },
  status: { type: String, enum: ['active', 'sold', 'expired'], default: 'active' },
  // Sample data seeded on a fresh database, kept apart from real listings.
  demo: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, {
  timestamps: true,
});

adSchema.pre('save', function setAuctionDefaults(next) {
  if (this.listingType === 'auction' && this.currentBid == null && this.startingBid != null) {
    this.currentBid = this.startingBid;
  }
  next();
});

const Ad = mongoose.model('Ad', adSchema);

module.exports = Ad;
