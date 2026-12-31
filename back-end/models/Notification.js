const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  // Support both userId-based (authenticated) and legacy bidderName-based lookups
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  bidderName: { type: String, trim: true },
  text: { type: String, required: true, maxlength: 300 },
  type: { type: String, enum: ['warning', 'info', 'success'], default: 'info' },
  read: { type: Boolean, default: false },
  adId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ad' },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Notification', notificationSchema);
