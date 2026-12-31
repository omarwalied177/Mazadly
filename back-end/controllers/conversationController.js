const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Ad = require('../models/Ad');
const Request = require('../models/Request');
const Notification = require('../models/Notification');

const { isParticipant, idOf } = require('../policies/access');
const { recordAudit } = require('../utils/audit');

// Participants may be raw ids or populated user documents, depending on the query.
const participantId = (p) => idOf(p);
const mine = (req, conversation) => isParticipant(req.user, conversation);

// ─── Start (or reopen) a thread ─────────────────────────────────────────────

const startConversation = async (req, res) => {
  if (!req.user) return res.status(401).json({ success: false, message: 'Sign in to send a message' });
  try {
    const { adId, requestId } = req.body || {};
    if (!adId && !requestId) {
      return res.status(400).json({ success: false, message: 'A listing or a request is required' });
    }

    let owner;
    if (adId) {
      const ad = await Ad.findById(adId);
      if (!ad) return res.status(404).json({ success: false, message: 'Listing not found' });
      owner = ad.createdBy;
      if (!owner) {
        return res.status(400).json({
          success: false,
          message: 'This is a sample listing with no seller account, so there is nobody to message.',
        });
      }
    } else {
      const request = await Request.findById(requestId);
      if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
      owner = request.createdBy;
      if (!owner) {
        return res.status(400).json({
          success: false,
          message: 'This is a sample request with no buyer account, so there is nobody to message.',
        });
      }
    }

    if (owner.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'This thread is your own listing' });
    }

    const filter = {
      participants: { $all: [req.user._id, owner] },
      ...(adId ? { ad: adId } : { request: requestId }),
    };
    let conversation = await Conversation.findOne(filter);
    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, owner],
        ...(adId ? { ad: adId } : { request: requestId }),
      });
    }
    await recordAudit(req, {
      action: 'conversation.started',
      targetType: 'Conversation',
      targetId: conversation._id,
      after: { about: adId ? 'listing' : 'request' },
    });
    res.status(200).json({ success: true, data: conversation });
  } catch (error) {
    if (error.kind === 'ObjectId') return res.status(404).json({ success: false, message: 'Listing not found' });
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── List my threads ────────────────────────────────────────────────────────

const listConversations = async (req, res) => {
  if (!req.user) return res.status(401).json({ success: false, message: 'Sign in to see your messages' });
  try {
    const conversations = await Conversation.find({ participants: req.user._id })
      .sort({ lastMessageAt: -1 })
      .limit(50)
      .populate('participants', 'name')
      .populate('ad', 'title')
      .populate('request', 'title');

    const data = await Promise.all(conversations.map(async (c) => {
      const unread = await Message.countDocuments({
        conversation: c._id,
        sender: { $ne: req.user._id },
        readBy: { $ne: req.user._id },
      });
      const other = (c.participants || []).find((p) => participantId(p) !== req.user._id.toString());
      return {
        id: c._id,
        with: other ? { id: other._id, name: other.name } : null,
        about: c.ad ? { type: 'listing', title: c.ad.title } : c.request ? { type: 'request', title: c.request.title } : null,
        lastMessageAt: c.lastMessageAt,
        lastMessagePreview: c.lastMessagePreview,
        unread,
      };
    }));

    const unreadTotal = data.reduce((sum, c) => sum + c.unread, 0);
    res.status(200).json({ success: true, count: data.length, unreadTotal, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Read one thread (marks it read) ────────────────────────────────────────

const getMessages = async (req, res) => {
  if (!req.user) return res.status(401).json({ success: false, message: 'Sign in to see your messages' });
  try {
    const conversation = await Conversation.findById(req.params.id)
      .populate('participants', 'name')
      .populate('ad', 'title')
      .populate('request', 'title');
    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found' });
    if (!mine(req, conversation)) {
      return res.status(403).json({ success: false, message: 'This conversation is not yours' });
    }

    await Message.updateMany(
      { conversation: conversation._id, sender: { $ne: req.user._id }, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );

    const messages = await Message.find({ conversation: conversation._id }).sort({ createdAt: 1 }).limit(500);
    const other = (conversation.participants || []).find((p) => participantId(p) !== req.user._id.toString());
    res.status(200).json({
      success: true,
      data: {
        id: conversation._id,
        with: other ? { id: other._id, name: other.name } : null,
        about: conversation.ad
          ? { type: 'listing', id: conversation.ad._id, title: conversation.ad.title }
          : conversation.request
          ? { type: 'request', id: conversation.request._id, title: conversation.request.title }
          : null,
        messages: messages.map((m) => ({
          id: m._id,
          mine: m.sender.toString() === req.user._id.toString(),
          body: m.body,
          createdAt: m.createdAt,
        })),
      },
    });
  } catch (error) {
    if (error.kind === 'ObjectId') return res.status(404).json({ success: false, message: 'Conversation not found' });
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Reply ──────────────────────────────────────────────────────────────────

const sendMessage = async (req, res) => {
  if (!req.user) return res.status(401).json({ success: false, message: 'Sign in to send a message' });
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found' });
    if (!mine(req, conversation)) {
      return res.status(403).json({ success: false, message: 'This conversation is not yours' });
    }
    const body = String(req.body && req.body.body ? req.body.body : '').trim();
    if (!body) return res.status(400).json({ success: false, message: 'Write a message first' });
    if (body.length > 2000) return res.status(400).json({ success: false, message: 'Messages are limited to 2000 characters' });

    const message = await Message.create({ conversation: conversation._id, sender: req.user._id, body, readBy: [req.user._id] });
    conversation.lastMessageAt = message.createdAt;
    conversation.lastMessagePreview = body.slice(0, 160);
    await conversation.save();

    // Replying means you have read the thread.
    await Message.updateMany(
      { conversation: conversation._id, sender: { $ne: req.user._id }, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );

    const other = conversation.participants.find((p) => participantId(p) !== req.user._id.toString());
    if (other) {
      await Notification.create({
        userId: other,
        text: `New message from ${req.user.name}`,
        type: 'info',
      });
    }

    await recordAudit(req, {
      action: 'message.sent', targetType: 'Conversation', targetId: conversation._id,
    });

    res.status(201).json({ success: true, data: { id: message._id, body: message.body, createdAt: message.createdAt, mine: true } });
  } catch (error) {
    if (error.kind === 'ObjectId') return res.status(404).json({ success: false, message: 'Conversation not found' });
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Unread badge for the nav ───────────────────────────────────────────────

const unreadCount = async (req, res) => {
  if (!req.user) return res.status(200).json({ success: true, unread: 0 });
  try {
    const ids = (await Conversation.find({ participants: req.user._id }).select('_id').lean()).map((c) => c._id);
    if (!ids.length) return res.status(200).json({ success: true, unread: 0 });
    const unread = await Message.countDocuments({
      conversation: { $in: ids },
      sender: { $ne: req.user._id },
      readBy: { $ne: req.user._id },
    });
    res.status(200).json({ success: true, unread });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { startConversation, listConversations, getMessages, sendMessage, unreadCount };
