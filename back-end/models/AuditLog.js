const mongoose = require('mongoose');

// One row per state change worth being able to explain later: who did it, to
// what, and what changed. Ids only - no emails, passwords, tokens or message
// bodies, because the log outlives the record it describes.
const auditLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  actorRole: { type: String, enum: ['user', 'admin', 'anonymous'], default: 'user' },
  action: { type: String, required: true, index: true },
  targetType: { type: String },
  targetId: { type: String },
  before: { type: mongoose.Schema.Types.Mixed },
  after: { type: mongoose.Schema.Types.Mixed },
  ip: { type: String },
  requestId: { type: String },
}, {
  timestamps: { createdAt: true, updatedAt: false },
});

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ actorId: 1, createdAt: -1 });
auditLogSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
