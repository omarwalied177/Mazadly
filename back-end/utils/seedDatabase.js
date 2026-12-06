const Ad = require('../models/Ad');
const Request = require('../models/Request');
const User = require('../models/User');

const demoAds = [
  {
    title: 'Vintage Leica M3 Camera',
    category: 'Collectibles',
    description: 'Classic Leica M3 in excellent working condition with original leather case.',
    condition: 'Used',
    images: ['https://images.unsplash.com/photo-1580299293053-98450e6500cb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600'],
    listingType: 'auction',
    startingBid: 800,
    bidIncrement: 50,
    auctionEndDate: new Date(Date.now() + 1000 * 60 * 60 * 26),
    sellerName: 'RetroLens_Shop',
    sellerRating: 4.9,
    watchers: 38,
  },
  {
    title: 'Rolex Submariner Date 1975',
    category: 'Jewelry & Watches',
    description: 'Authentic vintage Submariner with service history and original papers.',
    condition: 'Used',
    images: ['https://images.unsplash.com/photo-1636289026470-cb40ece1ebc3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600'],
    listingType: 'auction',
    startingBid: 5000,
    bidIncrement: 250,
    auctionEndDate: new Date(Date.now() + 1000 * 60 * 60 * 72),
    sellerName: 'TimelessPieces',
    sellerRating: 5.0,
    watchers: 94,
  },
  {
    title: "Nike Air Jordan 1 Chicago '85",
    category: 'Fashion & Apparel',
    description: 'Original Chicago colorway, size US 10, minor creasing on toe box.',
    condition: 'Used',
    images: ['https://images.unsplash.com/photo-1771874621249-e188866fe1d3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600'],
    listingType: 'auction',
    startingBid: 150,
    bidIncrement: 25,
    auctionEndDate: new Date(Date.now() + 1000 * 60 * 60 * 8),
    sellerName: 'KickVault',
    sellerRating: 4.7,
    watchers: 57,
  },
  {
    title: 'MacBook Pro 14" M3 Max',
    category: 'Electronics',
    description: '36GB RAM, 1TB SSD, space gray, AppleCare until 2026.',
    condition: 'Like New',
    images: ['https://images.unsplash.com/photo-1768046186826-2599d0a2db25?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600'],
    listingType: 'auction',
    startingBid: 1500,
    bidIncrement: 100,
    auctionEndDate: new Date(Date.now() + 1000 * 60 * 60 * 48),
    sellerName: 'AppleGadgets',
    sellerRating: 4.8,
    watchers: 42,
  },
  {
    title: 'Fauvist Oil Painting 1920s',
    category: 'Art & Antiques',
    description: 'Signed original canvas, professionally framed, provenance included.',
    condition: 'Used',
    images: ['https://images.unsplash.com/photo-1771797573259-263e2f21d152?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600'],
    listingType: 'auction',
    startingBid: 2000,
    bidIncrement: 200,
    auctionEndDate: new Date(Date.now() + 1000 * 60 * 60 * 30),
    sellerName: 'ArtHouseAuctions',
    sellerRating: 4.9,
    watchers: 73,
  },
  {
    title: 'Vintage Vinyl Record Player',
    category: 'Electronics',
    description: 'Fully restored turntable with new belt and stylus.',
    condition: 'Refurbished',
    images: ['https://images.unsplash.com/photo-1766353863056-e7a14b728a62?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600'],
    listingType: 'auction',
    startingBid: 100,
    bidIncrement: 25,
    auctionEndDate: new Date(Date.now() + 1000 * 60 * 60 * 60),
    sellerName: 'SoundWaves',
    sellerRating: 4.6,
    watchers: 21,
  },
];

const demoRequests = [
  {
    title: 'Sony A7III Mirrorless Camera',
    category: 'Electronics',
    specs: 'Looking for a used Sony A7III in good condition, preferably with original box and warranty card.',
    minBudget: 1500,
    maxBudget: 1900,
    urgency: 'days',
    offersCount: 6,
  },
  {
    title: 'Vintage Leica M3 Film Camera',
    category: 'Collectibles',
    specs: 'Searching for a Leica M3 in working condition. Minor cosmetic wear is acceptable.',
    minBudget: 800,
    maxBudget: 1200,
    urgency: 'week',
    offersCount: 3,
  },
  {
    title: 'Nike Air Jordan 1 Retro High OG',
    category: 'Fashion & Apparel',
    specs: 'Need size US 10. Preferably Chicago or Bred colorway. Deadstock preferred.',
    minBudget: 200,
    maxBudget: 350,
    urgency: 'flexible',
    offersCount: 11,
  },
];

async function seedDatabase() {
  const adCount = await Ad.countDocuments();
  if (adCount === 0) {
    await Ad.insertMany(demoAds);
    console.log(`Seeded ${demoAds.length} demo auction ads`);
  }

  const requestCount = await Request.countDocuments();
  if (requestCount === 0) {
    await Request.insertMany(demoRequests);
    console.log(`Seeded ${demoRequests.length} demo requests`);
  }

  // No default admin. A hardcoded password in a public repo is an open door.
  // Set ADMIN_EMAIL and ADMIN_PASSWORD in .env to create the first admin.
  const adminExists = await User.findOne({ role: 'admin' });
  if (!adminExists) {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    if (email && password) {
      await User.create({ name: 'Admin', email, password, role: 'admin' });
      console.log(`Admin account created for ${email}`);
    } else {
      console.log('No admin account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env to create one.');
    }
  }
}

module.exports = seedDatabase;
