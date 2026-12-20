const mongoose = require('mongoose');

// One thread per (listing or request, buyer). The seller is the owner of the
// listing or request, so a thread always has exactly two sides.
const conversationSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  ad: { type: mongoose.Schema.Types.ObjectId, ref: 'Ad' },
  request: { type: mongoose.Schema.Types.ObjectId, ref: 'Request' },
  lastMessageAt: { type: Date, default: Date.now },
  lastMessagePreview: { type: String, default: '', maxlength: 160 },
}, {
  timestamps: true,
});

conversationSchema.index({ ad: 1, participants: 1 });
conversationSchema.index({ request: 1, participants: 1 });
conversationSchema.index({ participants: 1, lastMessageAt: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);
