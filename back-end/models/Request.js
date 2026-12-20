const mongoose = require('mongoose');

const offerSchema = new mongoose.Schema({
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sellerName: { type: String, trim: true },
  price: { type: Number, required: true },
  note: { type: String, maxlength: 500 },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
}, {
  timestamps: true,
});

const requestSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  category: { type: String, required: true },
  specs: { type: String, required: true, maxlength: 1000 },

  minBudget: { type: Number, required: true },
  maxBudget: { type: Number, required: true },
  currency: { type: String, default: 'USD' },

  urgency: { type: String, required: true },

  referenceImage: { type: String },
  visibility: { type: String, enum: ['public', 'verified'], default: 'public' },

  offers: [offerSchema],
  offersCount: { type: Number, default: 0 },
  status: { type: String, enum: ['active', 'fulfilled', 'closed'], default: 'active' },
  demo: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, {
  timestamps: true,
});

const Request = mongoose.model('Request', requestSchema);

module.exports = Request;
