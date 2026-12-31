const Notification = require('../models/Notification');
const { asString, asText } = require('../policies/input');

const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({ success: true, data: notifications });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not load notifications' });
  }
};

const createNotification = async (req, res) => {
  try {
    const parsedText = asText((req.body || {}).text, 300, 'Notification text');
    if (parsedText.error) {
      return res.status(400).json({ success: false, message: parsedText.error });
    }
    const text = parsedText.value;
    const type = asString((req.body || {}).type, 10);
    const adId = (req.body || {}).adId;
    if (!text) {
      return res.status(400).json({ success: false, message: 'text is required' });
    }
    if (type && !['warning', 'info', 'success'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Unknown notification type' });
    }

    // Always written for the signed-in user, never for a userId supplied in the body.
    const notif = await Notification.create({
      userId: req.user._id,
      text,
      type: type || 'info',
      adId: adId || undefined
    });
    res.status(201).json({ success: true, data: notif });
  } catch (err) {
    res.status(400).json({ success: false, message: 'Could not create notification' });
  }
};

const markAllRead = async (req, res) => {
  try {
    await Notification.updateMany({ userId: req.user._id, read: false }, { read: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not update notifications' });
  }
};

module.exports = { getNotifications, createNotification, markAllRead };
