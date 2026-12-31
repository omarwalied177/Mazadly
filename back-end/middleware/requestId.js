const crypto = require('crypto');

// One id per request, echoed in the response header and in any error body, so a
// report of "it failed" can be matched to the log line without guessing.
const requestId = (req, res, next) => {
  const incoming = req.headers['x-request-id'];
  req.id = (typeof incoming === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(incoming))
    ? incoming
    : crypto.randomUUID();
  res.setHeader('X-Request-Id', req.id);
  next();
};

module.exports = requestId;
