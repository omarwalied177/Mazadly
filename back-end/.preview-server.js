// Local preview server: an in-memory MongoDB, the seeded sample data, and the
// API on port 5000. Nothing here touches the real database.
process.env.JWT_SECRET = process.env.JWT_SECRET || 'local-preview-secret-'.padEnd(48, 'x');
process.env.SEED_DEMO = 'true';
process.env.CORS_ORIGIN = 'http://localhost:5173';

const { MongoMemoryServer } = require('mongodb-memory-server');

(async () => {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri('mazadly-preview');
  await require('./config/db')();
  await require('./utils/seedDatabase')();
  const app = require('./app');
  app.listen(5000, () => console.log('API on 5000'));
})();
