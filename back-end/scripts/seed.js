// One-off seed for a deployed database:  npm run seed  (from back-end/, with MONGODB_URI set)
require('dotenv').config();
const connectDB = require('../config/db');
const seedDatabase = require('../utils/seedDatabase');

(async () => {
  await connectDB();
  await seedDatabase();
  console.log('Seed finished.');
  process.exit(0);
})().catch((error) => {
  console.error('Seed failed:', error.message);
  process.exit(1);
});
