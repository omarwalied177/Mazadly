// Every route is probed without a token. A route that answers anything other
// than 401 is public, so this file is the list of what is public: adding an
// unauthenticated route fails the suite until it is added here on purpose.
const test = require('node:test');
const assert = require('node:assert');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-'.padEnd(48, 'x');

const mongoose = require('mongoose');
// No database in a unit test: a query fails at once instead of buffering.
mongoose.set('bufferCommands', false);

const app = require('../app');

const PUBLIC = new Set([
  'POST /api/auth/register',
  'POST /api/auth/login',
  'GET /api/ads',
  'GET /api/ads/:id',
  'GET /api/requests',
  'GET /api/requests/:id',
  'GET /api/sellers/:id',
  'GET /api/health',
]);

const MOUNTS = [
  ['/api/auth', require('../routes/authRoutes')],
  ['/api/ads', require('../routes/adRoutes')],
  ['/api/requests', require('../routes/requestRoutes')],
  ['/api/bids', require('../routes/bidRoutes')],
  ['/api/conversations', require('../routes/conversationRoutes')],
  ['/api/notifications', require('../routes/notificationRoutes')],
  ['/api/admin', require('../routes/adminRoutes')],
  ['/api/orders', require('../routes/orderRoutes')],
  ['/api/sellers', require('../routes/sellerRoutes')],
];

// Fills :params with a valid ObjectId so the request reaches the auth guard.
const OBJECT_ID = '6b27d645815d9048848b75ad';
const fillParams = (path) => path.replace(/:[A-Za-z]+/g, OBJECT_ID);

const collectRoutes = () => {
  const routes = [];
  for (const [mount, router] of MOUNTS) {
    for (const layer of router.stack) {
      if (!layer.route) continue; // router-level guards, checked below
      const path = `${mount}${layer.route.path === '/' ? '' : layer.route.path}`;
      for (const method of Object.keys(layer.route.methods)) {
        routes.push({ key: `${method.toUpperCase()} ${path}`, method: method.toUpperCase(), path });
      }
    }
  }
  routes.push({ key: 'GET /api/health', method: 'GET', path: '/api/health' });
  return routes;
};

test('every route is protected unless it is on the public list', async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());
  const { port } = server.address();

  const routes = collectRoutes();
  assert.ok(routes.length >= 40, `expected the full route table, got ${routes.length}`);

  for (const route of routes) {
    const url = `http://127.0.0.1:${port}${fillParams(route.path)}`;
    const response = await fetch(url, {
      method: route.method,
      headers: { 'content-type': 'application/json' },
      body: ['POST', 'PUT', 'PATCH'].includes(route.method) ? '{}' : undefined,
    });

    if (PUBLIC.has(route.key)) {
      assert.notStrictEqual(
        response.status, 401,
        `${route.key} is on the public list but answered 401 - it is now protected`,
      );
    } else {
      assert.strictEqual(
        response.status, 401,
        `${route.key} answered ${response.status} without a token - it is not protected`,
      );
    }
  }
});

test('admin routes sit behind both the token and the admin guard', () => {
  const adminRouter = require('../routes/adminRoutes');
  const guards = adminRouter.stack
    .filter((layer) => !layer.route)
    .map((layer) => layer.handle.name);
  assert.ok(guards.includes('protect'), 'admin router is missing protect');
  assert.ok(guards.includes('adminOnly'), 'admin router is missing adminOnly');
});
