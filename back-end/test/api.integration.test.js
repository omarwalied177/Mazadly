// The API end to end against a real database: register, list, bid, offer,
// message - then try every one of those as the wrong person.
//
// The database is an in-memory MongoDB, so nothing outside this process is
// touched. When the binary cannot start (no network on a fresh clone), the test
// says so and skips rather than failing the whole run.
const test = require('node:test');
const assert = require('node:assert');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'integration-secret-'.padEnd(48, 'x');
process.env.SEED_DEMO = 'true';
process.env.CORS_ORIGIN = 'http://localhost:5173';

let MongoMemoryServer = null;
try {
  ({ MongoMemoryServer } = require('mongodb-memory-server'));
} catch {
  MongoMemoryServer = null;
}

const ROOT = '../';

test('the API enforces its rules end to end', {
  skip: MongoMemoryServer ? false : 'mongodb-memory-server is not installed',
}, async () => {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri('mazadly');

  await require(`${ROOT}config/db`)();
  await require(`${ROOT}utils/seedDatabase`)();

  const app = require(`${ROOT}app`);
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;

  const failures = [];
  let passed = 0;
  const check = (name, fn) => {
    try {
      fn();
      passed += 1;
    } catch (error) {
      failures.push(`${name}: ${error.message}`);
    }
  };

  const call = async (method, path, { token, body } = {}) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    let json = null;
    try {
      json = await response.json();
    } catch {
      json = null;
    }
    return { status: response.status, json };
  };

  const register = async (name, email) => {
    const response = await call('POST', '/api/auth/register', {
      body: { name, email, password: 'password123' },
    });
    assert.strictEqual(response.status, 201, `register ${email}: ${JSON.stringify(response.json)}`);
    return response.json.data.token;
  };

  try {
    const ali = await register('Ali', 'ali@example.com');
    const basma = await register('Basma', 'basma@example.com');
    const cam = await register('Cam', 'cam@example.com');

    // ─── credentials ────────────────────────────────────────────────────────
    let response = await call('POST', '/api/auth/register', {
      body: { name: 'X', email: 'x@example.com', password: 'short1' },
    });
    check('a short password is refused', () => assert.strictEqual(response.status, 400));

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await call('POST', '/api/auth/login', {
        body: { email: 'cam@example.com', password: 'wrong-password' },
      });
    }
    response = await call('POST', '/api/auth/login', {
      body: { email: 'cam@example.com', password: 'password123' },
    });
    check('five wrong passwords lock the account, even for the right one',
      () => assert.strictEqual(response.status, 429));

    // ─── listings and bids ──────────────────────────────────────────────────
    response = await call('POST', '/api/ads', {
      token: ali,
      body: {
        title: 'Test camera',
        category: 'Collectibles',
        description: 'A camera',
        condition: 'Used',
        images: ['https://example.com/camera.jpg'],
        listingType: 'auction',
        startingBid: 50,
        bidIncrement: 10,
        auctionEndDate: new Date(Date.now() + 86400000).toISOString(),
        // Everything below is a privilege escalation if it lands.
        status: 'sold',
        currentBid: 1,
        sellerRating: 5,
        demo: true,
        sellerName: 'Not Ali',
      },
    });
    assert.strictEqual(response.status, 201, JSON.stringify(response.json));
    const ad = response.json.data;
    check('the client cannot set status', () => assert.strictEqual(ad.status, 'active'));
    check('currentBid starts at the starting bid', () => assert.strictEqual(ad.currentBid, 50));
    check('the client cannot set sellerRating', () => assert.strictEqual(ad.sellerRating, undefined));
    check('sellerName comes from the account', () => assert.strictEqual(ad.sellerName, 'Ali'));

    response = await call('POST', `/api/ads/${ad._id}/bids`, { token: basma, body: { amount: 60 } });
    check('another user can bid', () => assert.strictEqual(response.status, 201));
    response = await call('POST', `/api/ads/${ad._id}/bids`, { token: ali, body: { amount: 100 } });
    check('the seller cannot bid on their own listing', () => assert.strictEqual(response.status, 400));
    response = await call('POST', `/api/ads/${ad._id}/bids`, { token: basma, body: { amount: 60 } });
    check('a bid below the minimum is refused', () => assert.strictEqual(response.status, 409));
    response = await call('POST', `/api/ads/${ad._id}/bids`, { token: basma, body: { amount: 70 } });
    check('a bid at the minimum is accepted', () => assert.strictEqual(response.status, 201));

    response = await call('DELETE', `/api/ads/${ad._id}`, { token: cam });
    check('a stranger cannot delete the listing', () => assert.strictEqual(response.status, 403));
    response = await call('DELETE', `/api/ads/${ad._id}`, { token: ali });
    check('the seller cannot delete a listing that has bids', () => assert.strictEqual(response.status, 409));

    // ─── requests and offers ────────────────────────────────────────────────
    response = await call('POST', '/api/requests', {
      token: ali,
      body: {
        title: 'Need a desk',
        category: 'Home & Furniture',
        specs: 'Wood',
        minBudget: 100,
        maxBudget: 300,
        urgency: 'week',
        status: 'fulfilled',
        offers: [{ price: 1, status: 'accepted' }],
      },
    });
    assert.strictEqual(response.status, 201, JSON.stringify(response.json));
    const request = response.json.data;
    check('a request cannot be created already fulfilled', () => assert.strictEqual(request.status, 'active'));
    check('a request cannot arrive with offers attached', () => assert.strictEqual((request.offers || []).length, 0));

    response = await call('POST', `/api/requests/${request._id}/offers`, {
      token: basma, body: { price: 150, note: 'I have one' },
    });
    check('a seller can offer', () => assert.strictEqual(response.status, 201));
    const offerId = response.json.data._id;
    response = await call('POST', `/api/requests/${request._id}/offers`, { token: ali, body: { price: 10 } });
    check('the buyer cannot offer on their own request', () => assert.strictEqual(response.status, 400));

    response = await call('GET', `/api/requests/${request._id}`);
    check('a stranger sees no offers', () => assert.strictEqual(response.json.data.offers, undefined));
    check('a stranger still sees the offer count', () => assert.strictEqual(response.json.data.offersCount, 1));
    response = await call('GET', `/api/requests/${request._id}`, { token: ali });
    check('the buyer sees the offers', () => assert.strictEqual(response.json.data.offers.length, 1));
    response = await call('PUT', `/api/requests/${request._id}/offers/${offerId}/accept`, { token: cam });
    check('a stranger cannot accept the offer', () => assert.strictEqual(response.status, 403));
    response = await call('PUT', `/api/requests/${request._id}/offers/${offerId}/accept`, { token: ali });
    check('the buyer can accept the offer', () => assert.strictEqual(response.status, 200));
    response = await call('PUT', `/api/requests/${request._id}`, { token: cam, body: { title: 'hijacked' } });
    check('a stranger cannot edit the request', () => assert.strictEqual(response.status, 403));

    // ─── conversations ──────────────────────────────────────────────────────
    response = await call('POST', '/api/conversations', { token: basma, body: { requestId: request._id } });
    assert.strictEqual(response.status, 200, JSON.stringify(response.json));
    const conversationId = response.json.data._id;
    response = await call('GET', `/api/conversations/${conversationId}/messages`, { token: cam });
    check('a stranger cannot read the thread', () => assert.strictEqual(response.status, 403));
    response = await call('POST', `/api/conversations/${conversationId}/messages`, { token: cam, body: { body: 'hi' } });
    check('a stranger cannot post into the thread', () => assert.strictEqual(response.status, 403));
    response = await call('GET', `/api/conversations/${conversationId}/messages`, { token: basma });
    check('a participant can read the thread', () => assert.strictEqual(response.status, 200));

    // ─── admin ──────────────────────────────────────────────────────────────
    const User = require(`${ROOT}models/User`);
    response = await call('GET', '/api/admin/stats', { token: basma });
    check('a normal user is refused the admin panel', () => assert.strictEqual(response.status, 403));
    await User.updateOne({ email: 'basma@example.com' }, { role: 'admin' });
    response = await call('GET', '/api/admin/stats', { token: basma });
    check('an admin gets the stats', () => assert.strictEqual(response.status, 200));
    const basmaId = (await User.findOne({ email: 'basma@example.com' }))._id;
    response = await call('DELETE', `/api/admin/users/${basmaId}`, { token: basma });
    check('the only admin cannot delete themselves', () => assert.strictEqual(response.status, 400));

    // ─── public reads ───────────────────────────────────────────────────────
    // Every route on the public list has to answer 200 without a token. This is
    // what catches a controller that throws for anonymous callers.
    for (const path of ['/api/ads', '/api/ads?limit=1', '/api/requests', '/api/requests?limit=1']) {
      response = await call('GET', path);
      check(`anonymous GET ${path} answers 200`, () => assert.strictEqual(response.status, 200));
    }
    response = await call('GET', `/api/ads/${ad._id}`);
    check('anonymous GET a listing answers 200', () => assert.strictEqual(response.status, 200));
    response = await call('GET', `/api/requests/${request._id}`);
    check('anonymous GET a request answers 200', () => assert.strictEqual(response.status, 200));

    // ─── query and body hygiene ─────────────────────────────────────────────
    response = await call('GET', '/api/ads?category[$ne]=nothing');
    check('an operator in the query string is ignored, not executed', () => assert.strictEqual(response.status, 200));
    response = await call('POST', '/api/notifications', { token: ali, body: { text: 'x'.repeat(400) } });
    check('an over-long notification is refused', () => assert.strictEqual(response.status, 400));
    response = await call('POST', '/api/auth/login', { body: { email: { $ne: null }, password: 'password123' } });
    check('an object as the email is refused', () => assert.strictEqual(response.status, 400));
    response = await call('GET', '/api/health');
    check('health reports the database as up', () => assert.strictEqual(response.json.database, 'up'));

    // ─── tokens ─────────────────────────────────────────────────────────────
    response = await call('PUT', '/api/auth/password', {
      token: ali, body: { currentPassword: 'password123', newPassword: 'newpassword1' },
    });
    check('a password change succeeds', () => assert.strictEqual(response.status, 200));
    const freshToken = response.json.data.token;
    response = await call('GET', '/api/auth/me', { token: ali });
    check('the old token stops working after a password change', () => assert.strictEqual(response.status, 401));
    response = await call('GET', '/api/auth/me', { token: freshToken });
    check('the new token works', () => assert.strictEqual(response.status, 200));

    // ─── second factor ──────────────────────────────────────────────────────
    const totp = require(`${ROOT}utils/totp`);
    const currentCode = (secret) => totp.hotp(totp.base32Decode(secret), Math.floor(Date.now() / 1000 / 30));

    response = await call('POST', '/api/auth/2fa/setup', { token: freshToken });
    const secret = response.json.data.secret;
    check('setup returns a secret that verifies', () => assert.ok(totp.verifyTotp(secret, currentCode(secret))));
    response = await call('POST', '/api/auth/2fa/enable', { token: freshToken, body: { code: currentCode(secret) } });
    check('two factor switches on', () => assert.strictEqual(response.status, 200));

    response = await call('POST', '/api/auth/login', { body: { email: 'ali@example.com', password: 'newpassword1' } });
    check('sign-in now asks for the code', () => assert.strictEqual(response.status, 401));
    check('and says why', () => assert.strictEqual(response.json.twoFactorRequired, true));
    response = await call('POST', '/api/auth/login', {
      body: { email: 'ali@example.com', password: 'newpassword1', totp: currentCode(secret) },
    });
    check('sign-in with the code succeeds', () => assert.strictEqual(response.status, 200));

    // ─── audit trail ────────────────────────────────────────────────────────
    const AuditLog = require(`${ROOT}models/AuditLog`);
    const actions = (await AuditLog.find().select('action').lean()).map((row) => row.action);
    check('bids are audited', () => assert.ok(actions.includes('bid.placed')));
    check('failed sign-ins are audited', () => assert.ok(actions.includes('auth.login_failed')));
    check('accepting an offer is audited', () => assert.ok(actions.includes('offer.accepted')));
    const passwordChange = await AuditLog.findOne({ action: 'auth.password_changed' }).lean();
    check('a password change audit line carries no secret', () => {
      assert.ok(!/password123|newpassword1/i.test(JSON.stringify(passwordChange)));
    });
  } finally {
    server.close();
    // Without this the open connection keeps the test runner alive.
    await require('mongoose').disconnect();
    await mongod.stop();
  }

  assert.deepStrictEqual(failures, [], `${failures.length} of ${passed + failures.length} checks failed`);
  assert.ok(passed >= 40, `only ${passed} checks ran`);
});
