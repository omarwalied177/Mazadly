// The Express application, without listening on a port.
// server.js runs it locally; api/index.js runs it as a Vercel function.
const express = require('express');
const mongoose = require('mongoose');

const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');

dotenv.config();

const requestId = require('./middleware/requestId');
const { apiLimiter, writeLimiter, authLimiter } = require('./middleware/rateLimiters');

const authRoutes = require('./routes/authRoutes');
const adRoutes = require('./routes/adRoutes');
const requestRoutes = require('./routes/requestRoutes');
const bidRoutes = require('./routes/bidRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const conversationRoutes = require('./routes/conversationRoutes');
const orderRoutes = require('./routes/orderRoutes');
const sellerRoutes = require('./routes/sellerRoutes');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);
// Flat query strings only: `?a[b]=c` is refused instead of parsed into an
// object, so a filter value can never arrive as a Mongo operator.
app.set('query parser', 'simple');

app.use(requestId);

// The API answers JSON. It never renders HTML, so its policy can be the
// strictest one: nothing may be loaded, framed or submitted anywhere.
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      'default-src': ["'none'"],
      'frame-ancestors': ["'none'"],
      'base-uri': ["'none'"],
      'form-action': ["'none'"],
    },
  },
  crossOriginResourcePolicy: { policy: 'same-site' },
  referrerPolicy: { policy: 'no-referrer' },
  hsts: { maxAge: 63072000, includeSubDomains: true, preload: true },
}));

// Only the origins listed in CORS_ORIGIN may call this API from a browser.
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    // No origin = same-origin, curl, or a server-to-server call.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    const error = new Error('Not allowed by CORS');
    error.status = 403;
    return callback(error);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  maxAge: 600,
}));

app.use('/api', apiLimiter);
app.use('/api', writeLimiter);

// Credentials get their own, tighter budget.
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// The post-ad form still sends its photos as base64 data URLs, so this one
// route needs a bigger body than anything else. Everything else stays small.
app.use('/api/ads', express.json({ limit: '12mb' }), adRoutes);
app.use(express.json({ limit: '256kb' }));

app.use('/api/auth', authRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/bids', bidRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/sellers', sellerRoutes);
app.use('/api/admin', adminRoutes);

// Liveness plus the one dependency that matters, so a bad deploy is visible
// from outside without reading logs.
app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    success: connected,
    status: connected ? 'ok' : 'degraded',
    database: connected ? 'up' : 'down',
  });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Not found', requestId: req.id });
});

// Every error leaves as JSON with a request id and never with a stack trace.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;

  if (status >= 500) {
    console.error(`[${req.id}] ${req.method} ${req.originalUrl} failed:`, err.message);
  }

  let message = 'Server error';
  if (status < 500) {
    if (err.type === 'entity.too.large') message = 'That request is too large';
    else if (err.name === 'MulterError') message = 'That upload is not allowed';
    else message = err.message || 'Request failed';
  }

  res.status(status).json({ success: false, message, requestId: req.id });
});

module.exports = app;
