const AuditLog = require('../models/AuditLog');

// Best effort by design: an audit write must never be the reason a request
// fails, but it is awaited so the row lands before the response goes out.
const recordAudit = async (req, { action, targetType, targetId, before, after }) => {
  try {
    await AuditLog.create({
      actorId: req && req.user ? req.user._id : undefined,
      actorRole: req && req.user ? (req.user.role === 'admin' ? 'admin' : 'user') : 'anonymous',
      action,
      targetType,
      targetId: targetId == null ? undefined : String(targetId),
      before,
      after,
      ip: req ? req.ip : undefined,
      requestId: req ? req.id : undefined,
    });
  } catch (error) {
    console.error('Audit write failed:', action, error.message);
  }
};

module.exports = { recordAudit };
