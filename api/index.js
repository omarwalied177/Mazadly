// Vercel serverless entry point for the Mazadly API.
// Express does not run as a long-lived server on Vercel, so every /api/* request
// is routed to this function, which keeps the Mongo connection between invocations.
const app = require('../back-end/app');
const connectDB = require('../back-end/config/db');

let connection = null;

module.exports = async (req, res) => {
  try {
    if (!connection) {
      connection = connectDB();
    }
    await connection;
  } catch (error) {
    // A failed connection is retried on the next request instead of being cached.
    connection = null;
    res.status(503).json({ success: false, message: 'Database unavailable' });
    return;
  }

  return app(req, res);
};
