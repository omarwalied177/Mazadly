// Orders: the rules as pure functions, then the same rules through the API
// against a real database.
//
// The point of the API half is not that the happy path works. It is that the
// wrong person cannot move an order, and that the amount is never taken from
// the request body.
const test = require('node:test');
const assert = require('node:assert');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'orders-secret-'.padEnd(48, 'x');
process.env.SEED_DEMO = 'false';
process.env.CORS_ORIGIN = 'http://localhost:5173';

const policy = require('../policies/orders');
const { orderInput } = require('../policies/input');

const buyer = { _id: 'buyer1', role: 'user' };
const seller = { _id: 'seller1', role: 'user' };
const stranger = { _id: 'other1', role: 'user' };
const admin = { _id: 'admin1', role: 'admin' };

const order = (overrides = {}) => ({
  buyer: 'buyer1', seller: 'seller1', status: 'awaiting_payment', ...overrides,
});

test('only the people on the order can read it', () => {
  const row = order();
  assert.strictEqual(policy.canSeeOrder(buyer, row), true);
  assert.strictEqual(policy.canSeeOrder(seller, row), true);
  assert.strictEqual(policy.canSeeOrder(admin, row), true);
  assert.strictEqual(policy.canSeeOrder(stranger, row), false);
  assert.strictEqual(policy.canSeeOrder(null, row), false);
});

test('a fixed listing can be bought by anyone but its seller, while it is active', () => {
  const ad = { listingType: 'fixed', status: 'active', createdBy: 'seller1', fixedPrice: 250 };
  assert.strictEqual(policy.canBuyFixed(buyer, ad), true);
  assert.strictEqual(policy.canBuyFixed(seller, ad), false);
  assert.strictEqual(policy.canBuyFixed(buyer, { ...ad, status: 'sold' }), false);
  assert.strictEqual(policy.canBuyFixed(buyer, { ...ad, status: 'expired' }), false);
  assert.strictEqual(policy.canBuyFixed(buyer, { ...ad, listingType: 'auction' }), false);
  assert.strictEqual(policy.canBuyFixed(buyer, { ...ad, createdBy: null }), false, 'a sample listing has no seller to pay');
});

test('an auction can be settled only by the top bidder, only after it ends', () => {
  const ended = new Date(Date.now() - 60_000).toISOString();
  const running = new Date(Date.now() + 60_000).toISOString();
  const ad = { listingType: 'auction', status: 'active', auctionEndDate: ended, createdBy: 'seller1' };
  const winningBid = { amount: 900, createdBy: 'buyer1' };

  assert.strictEqual(policy.canOrderAuction(buyer, ad, winningBid), true);
  assert.strictEqual(policy.canOrderAuction(stranger, ad, winningBid), false, 'not the winner');
  assert.strictEqual(policy.canOrderAuction(buyer, { ...ad, auctionEndDate: running }, winningBid), false, 'still running');
  assert.strictEqual(policy.canOrderAuction(buyer, ad, null), false, 'nobody bid');
  assert.strictEqual(policy.canOrderAuction(buyer, ad, { amount: 900, createdBy: null }), false);
});

test('the amount comes from the listing or the winning bid, never from the caller', () => {
  assert.strictEqual(policy.amountFor({ listingType: 'fixed', fixedPrice: 300 }, null), 300);
  assert.strictEqual(policy.amountFor({ listingType: 'auction', currentBid: 120 }, { amount: 480 }), 480);
  assert.strictEqual(policy.amountFor({ listingType: 'auction', currentBid: 120 }, null), 120);
  assert.strictEqual(policy.amountFor({ listingType: 'fixed' }, null), null);
});

test('a deal runs forward only, and each side confirms its own half', () => {
  const row = order();
  // seller confirms the money and the parcel
  assert.strictEqual(policy.canMoveOrder(seller, row, 'paid'), true);
  assert.strictEqual(policy.canMoveOrder(seller, row, 'shipped'), false, 'cannot skip payment');
  assert.strictEqual(policy.canMoveOrder(seller, row, 'received'), false, 'only the buyer confirms receipt');

  // buyer confirms receipt, and may cancel only before any money moved
  const paid = order({ status: 'paid' });
  const shipped = order({ status: 'shipped' });
  assert.strictEqual(policy.canMoveOrder(buyer, row, 'cancelled'), true);
  assert.strictEqual(policy.canMoveOrder(buyer, paid, 'cancelled'), false, 'after paying, a refund is a conversation, not a button');
  assert.strictEqual(policy.canMoveOrder(buyer, shipped, 'received'), true);
  assert.strictEqual(policy.canMoveOrder(buyer, shipped, 'paid'), false);

  // a stranger and a finished order
  assert.strictEqual(policy.canMoveOrder(stranger, row, 'paid'), false);
  assert.strictEqual(policy.canMoveOrder(seller, order({ status: 'received' }), 'cancelled'), false);
  assert.strictEqual(policy.canMoveOrder(admin, order({ status: 'shipped' }), 'received'), true);
});

test('a rating is the buyer\'s, after receipt, once', () => {
  const row = order({ status: 'received' });
  assert.strictEqual(policy.canRateOrder(buyer, row), true);
  assert.strictEqual(policy.canRateOrder(seller, row), false, 'the seller cannot rate the buyer');
  assert.strictEqual(policy.canRateOrder(admin, row), false, 'nor can an admin');
  assert.strictEqual(policy.canRateOrder(buyer, order({ status: 'shipped' })), false, 'not before receipt');
  assert.strictEqual(policy.canRateOrder(buyer, order({ status: 'received', rating: { score: 5 } })), false, 'once only');
});

test('the order form accepts only what the buyer owns', () => {
  const good = {
    paymentMethod: 'instapay',
    shipping: { name: 'Omar', phone: '+201145067508', city: 'Cairo', address: '12 Nile Street, Agouza' },
    // fields a caller must not be able to set:
    amount: 1, status: 'received', seller: 'attacker', listingTitle: 'Free camera',
  };
  const { value, error } = orderInput(good);
  assert.strictEqual(error, undefined);
  assert.deepStrictEqual(Object.keys(value).sort(), ['paymentMethod', 'shipping']);
  assert.strictEqual(value.amount, undefined);
  assert.strictEqual(value.status, undefined);

  assert.ok(orderInput({ ...good, paymentMethod: 'cash' }).error);
  assert.ok(orderInput({ ...good, shipping: { ...good.shipping, phone: 'call me' } }).error);
  assert.ok(orderInput({ ...good, shipping: { ...good.shipping, address: '' } }).error);
});

// ─── Through the API ────────────────────────────────────────────────────────

let MongoMemoryServer = null;
try {
  ({ MongoMemoryServer } = require('mongodb-memory-server'));
} catch {
  MongoMemoryServer = null;
}

test('the order endpoints keep each side to its own half', {
  skip: MongoMemoryServer ? false : 'mongodb-memory-server is not installed',
}, async () => {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri('mazadly-orders');

  await require('../config/db')();
  const app = require('../app');
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;

  const call = async (method, path, { token, body } = {}) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, json: await response.json().catch(() => null) };
  };

  const register = async (name, email) => {
    const response = await call('POST', '/api/auth/register', { body: { name, email, password: 'password123' } });
    assert.strictEqual(response.status, 201, JSON.stringify(response.json));
    return { token: response.json.data.token, id: response.json.data.user?._id || response.json.data._id };
  };

  try {
    const sellerAccount = await register('Seller', 'seller@example.com');
    const buyerAccount = await register('Buyer', 'buyer@example.com');
    const otherAccount = await register('Other', 'other@example.com');

    // A fixed-price listing, posted by the seller.
    const created = await call('POST', '/api/ads', {
      token: sellerAccount.token,
      body: {
        title: 'Nikon FM2 body',
        category: 'Cameras',
        description: 'Working body, slight brassing.',
        condition: 'Used',
        images: ['https://example.com/camera.jpg'],
        listingType: 'fixed',
        fixedPrice: 4500,
      },
    });
    assert.strictEqual(created.status, 201, JSON.stringify(created.json));
    const adId = created.json.data._id;

    const shipping = { name: 'Buyer', phone: '+201000000000', city: 'Cairo', address: '1 Test Street' };

    // A stranger cannot buy it either, and the seller cannot buy their own.
    let response = await call('POST', '/api/orders', {
      token: sellerAccount.token,
      body: { adId, paymentMethod: 'instapay', shipping },
    });
    assert.strictEqual(response.status, 403, 'the seller cannot buy their own listing');

    // The amount in the body is ignored: 1 EGP does not buy a 4500 EGP camera.
    response = await call('POST', '/api/orders', {
      token: buyerAccount.token,
      body: { adId, amount: 1, paymentMethod: 'instapay', shipping },
    });
    assert.strictEqual(response.status, 201, JSON.stringify(response.json));
    const orderId = response.json.data._id;
    assert.strictEqual(response.json.data.amount, 4500);
    assert.strictEqual(response.json.data.status, 'awaiting_payment');

    // A second buyer loses, because the listing is now sold.
    response = await call('POST', '/api/orders', {
      token: otherAccount.token,
      body: { adId, paymentMethod: 'cash_on_delivery', shipping },
    });
    assert.strictEqual(response.status, 403, 'the listing is sold');

    // The buyer cannot mark their own order paid.
    response = await call('PATCH', `/api/orders/${orderId}/status`, {
      token: buyerAccount.token, body: { status: 'paid' },
    });
    assert.strictEqual(response.status, 403);

    // The seller can, then ships it.
    response = await call('PATCH', `/api/orders/${orderId}/status`, {
      token: sellerAccount.token, body: { status: 'paid' },
    });
    assert.strictEqual(response.status, 200, JSON.stringify(response.json));
    response = await call('PATCH', `/api/orders/${orderId}/status`, {
      token: sellerAccount.token, body: { status: 'shipped' },
    });
    assert.strictEqual(response.status, 200);

    // The buyer confirms receipt.
    response = await call('PATCH', `/api/orders/${orderId}/status`, {
      token: buyerAccount.token, body: { status: 'received' },
    });
    assert.strictEqual(response.status, 200, JSON.stringify(response.json));

    // A third party cannot read the order, and the address never leaks.
    response = await call('GET', `/api/orders/${orderId}`, { token: otherAccount.token });
    assert.strictEqual(response.status, 403);
    response = await call('GET', `/api/orders/${orderId}`, { token: buyerAccount.token });
    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.json.data.shipping.address, '1 Test Street');

    // A non-admin gets nothing from the full list.
    response = await call('GET', '/api/orders', { token: buyerAccount.token });
    assert.strictEqual(response.status, 403);

    // And the seller sees it in their sales, the buyer in their purchases.
    response = await call('GET', '/api/orders/selling', { token: sellerAccount.token });
    assert.strictEqual(response.json.count, 1);
    response = await call('GET', '/api/orders/mine', { token: buyerAccount.token });
    assert.strictEqual(response.json.count, 1);
  } finally {
    server.close();
    await require('mongoose').disconnect();
    await mongod.stop();
  }
});
