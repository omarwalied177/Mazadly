// The public seller page: enough to decide whether to deal with someone, and
// nothing more. The email address never appears, and a sale only counts once
// the buyer has confirmed the item arrived.
const test = require('node:test');
const assert = require('node:assert');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'sellers-secret-'.padEnd(48, 'x');
process.env.SEED_DEMO = 'false';
process.env.CORS_ORIGIN = 'http://localhost:5173';

const { normalizeCondition, CONDITION_GRADES } = require('../policies/conditions');

test('a condition is one of five grades, whatever case it arrives in', () => {
  assert.strictEqual(normalizeCondition('used'), 'Used');
  assert.strictEqual(normalizeCondition('Like new'), 'Like New');
  assert.strictEqual(normalizeCondition('FOR  PARTS'), 'For Parts');
  assert.strictEqual(normalizeCondition('refurbished'), 'Refurbished');
  assert.strictEqual(normalizeCondition('excellent'), null);
  assert.strictEqual(normalizeCondition(''), null);
  assert.strictEqual(normalizeCondition(undefined), null);
  assert.strictEqual(CONDITION_GRADES.length, 5);
});

let MongoMemoryServer = null;
try {
  ({ MongoMemoryServer } = require('mongodb-memory-server'));
} catch {
  MongoMemoryServer = null;
}

test('the seller page shows history and never the email', {
  skip: MongoMemoryServer ? false : 'mongodb-memory-server is not installed',
}, async () => {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri('mazadly-sellers');

  await require('../config/db')();
  const app = require('../app');
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;

  const call = async (method, path, { token, body } = {}) => {
    const response = await fetch(base + path, {
      method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, json: await response.json().catch(() => null) };
  };

  const register = async (name, email) => {
    const response = await call('POST', '/api/auth/register', { body: { name, email, password: 'password123' } });
    assert.strictEqual(response.status, 201, JSON.stringify(response.json));
    return response.json.data.token;
  };

  try {
    const sellerToken = await register('Salma Hassan', 'salma@example.com');
    const buyerToken = await register('Omar Walied', 'omar@example.com');
    const sellerId = (await call('GET', '/api/auth/me', { token: sellerToken })).json.data.id;

    const ad = await call('POST', '/api/ads', {
      token: sellerToken,
      body: {
        title: 'Nikon FM2 body',
        category: 'Collectibles',
        description: 'Working body, clean glass.',
        condition: 'used',
        images: ['https://example.com/camera.jpg'],
        listingType: 'fixed',
        fixedPrice: 4500,
      },
    });
    assert.strictEqual(ad.status, 201, JSON.stringify(ad.json));

    let response = await call('GET', `/api/sellers/${sellerId}`);
    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.json.data.name, 'Salma Hassan');
    assert.strictEqual(response.json.data.activeListings, 1);
    assert.strictEqual(response.json.data.completedSales, 0);
    assert.strictEqual(response.json.data.listings.length, 1);
    assert.ok(!('email' in response.json.data), 'the email address is not published');
    assert.ok(!JSON.stringify(response.json).includes('salma@example.com'), 'no email anywhere in the payload');

    // One order, paid and shipped but not yet received, is not a completed sale.
    const order = await call('POST', '/api/orders', {
      token: buyerToken,
      body: {
        adId: ad.json.data._id,
        paymentMethod: 'instapay',
        shipping: { name: 'Omar', phone: '+201000000000', city: 'Cairo', address: '1 Test Street' },
      },
    });
    const orderId = order.json.data._id;
    await call('PATCH', `/api/orders/${orderId}/status`, { token: sellerToken, body: { status: 'paid' } });
    await call('PATCH', `/api/orders/${orderId}/status`, { token: sellerToken, body: { status: 'shipped' } });

    response = await call('GET', `/api/sellers/${sellerId}`);
    assert.strictEqual(response.json.data.completedSales, 0, 'shipped is not received');

    await call('PATCH', `/api/orders/${orderId}/status`, { token: buyerToken, body: { status: 'received' } });
    response = await call('GET', `/api/sellers/${sellerId}`);
    assert.strictEqual(response.json.data.completedSales, 1);

    // The listing is sold, so it is no longer in the shop window.
    assert.strictEqual(response.json.data.activeListings, 0);
    assert.deepStrictEqual(response.json.data.rating, { average: null, count: 0 }, 'no rating yet');

    // Only the buyer rates, only after receipt, only once, and only 1 to 5.
    response = await call('POST', `/api/orders/${orderId}/rating`, { token: sellerToken, body: { score: 5 } });
    assert.strictEqual(response.status, 403, 'a seller cannot rate their own sale');
    response = await call('POST', `/api/orders/${orderId}/rating`, { token: buyerToken, body: { score: 6 } });
    assert.strictEqual(response.status, 400, 'six is not a rating');
    response = await call('POST', `/api/orders/${orderId}/rating`, { token: buyerToken, body: { score: 4 } });
    assert.strictEqual(response.status, 200, JSON.stringify(response.json));
    assert.strictEqual(response.json.data.rating.score, 4);

    response = await call('POST', `/api/orders/${orderId}/rating`, { token: buyerToken, body: { score: 1 } });
    assert.strictEqual(response.status, 403, 'a rating cannot be replaced after the fact');

    response = await call('GET', `/api/sellers/${sellerId}`);
    assert.deepStrictEqual(response.json.data.rating, { average: 4, count: 1 });

    response = await call('GET', '/api/sellers/6b27d645815d9048848b75ad');
    assert.strictEqual(response.status, 404, 'an unknown id is a 404, not an empty page');
    response = await call('GET', '/api/sellers/not-an-id');
    assert.strictEqual(response.status, 404);
  } finally {
    server.close();
    await require('mongoose').disconnect();
    await mongod.stop();
  }
});
