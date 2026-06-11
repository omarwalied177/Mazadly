const Notification = require('../models/Notification');

const getNotifications = async (req, res) => {
  try {
    // Support lookup by userId OR legacy bidderName
    const { userId, bidderName } = req.query;

    let query = {};
    if (userId) {
      query.userId = userId;
    } else if (bidderName) {
      query.bidderName = bidderName;
    } else {
      return res.status(400).json({ success: false, message: 'userId or bidderName is required' });
    }

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({ success: true, data: notifications });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createNotification = async (req, res) => {
  try {
    const { userId, bidderName, text, type, adId } = req.body;
    if ((!userId && !bidderName) || !text) {
      return res.status(400).json({ success: false, message: 'userId (or bidderName) and text are required' });
    }

    const notif = await Notification.create({
      userId: userId || undefined,
      bidderName: bidderName || undefined,
      text,
      type: type || 'info',
      adId: adId || undefined
    });
    res.status(201).json({ success: true, data: notif });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

const markAllRead = async (req, res) => {
  try {
    const { userId, bidderName } = req.query;

    let query = { read: false };
    if (userId) {
      query.userId = userId;
    } else if (bidderName) {
      query.bidderName = bidderName;
    } else {
      return res.status(400).json({ success: false, message: 'userId or bidderName is required' });
    }

    await Notification.updateMany(query, { read: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getNotifications, createNotification, markAllRead };
