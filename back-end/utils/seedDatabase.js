const Ad = require('../models/Ad');
const Request = require('../models/Request');
const User = require('../models/User');

// Sample data for a fresh database. Every row is tagged `demo: true` so it is
// clearly separated from listings a real user posts.
const img = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=75`;

const HOUR = 60 * 60 * 1000;
const at = (hours) => new Date(Date.now() + hours * HOUR);

// End dates for the demo auctions, in hours from the moment the demo is
// (re)seeded. Used again by refreshDemoAuctions below.
const DEMO_END_HOURS = [2, 6, 11, 26, 44, 54, 76, 120];

const demoAds = [
  {
    title: 'Vintage Rangefinder Camera',
    category: 'Collectibles',
    condition: 'Used',
    description:
      '35mm rangefinder with a working light meter and clean glass. Includes the original leather half-case and a fresh roll of film. Small brassing on the top plate, no dents.',
    images: [img('1580299293053-98450e6500cb')],
    listingType: 'auction',
    startingBid: 800,
    bidIncrement: 50,
    currentBid: 950,
    bidsCount: 6,
    auctionEndDate: at(DEMO_END_HOURS[0]),
    sellerName: 'RetroLens',
    sellerRating: 4.9,
  },
  {
    title: 'Gold Dress Watch, 1970s',
    category: 'Jewelry & Watches',
    condition: 'Used',
    description:
      'Manual-wind dress watch on a gold-tone bracelet. Serviced this year, keeps good time. Case is 34mm, bracelet fits up to 19cm. Comes with the service receipt.',
    images: [img('1636289026470-cb40ece1ebc3')],
    listingType: 'auction',
    startingBid: 500,
    bidIncrement: 25,
    currentBid: 525,
    bidsCount: 2,
    auctionEndDate: at(DEMO_END_HOURS[1]),
    sellerName: 'TimelessPieces',
    sellerRating: 4.8,
  },
  {
    title: 'MacBook Pro 14" M3 Max, 36GB',
    category: 'Electronics',
    condition: 'Like new',
    description:
      'Space grey, 36GB unified memory, 1TB SSD. 84 charge cycles, battery health normal. AppleCare until 2027. Ships in the original box with the 96W charger.',
    images: [img('1768046186826-2599d0a2db25')],
    listingType: 'auction',
    startingBid: 1500,
    bidIncrement: 100,
    currentBid: 1720,
    bidsCount: 3,
    auctionEndDate: at(DEMO_END_HOURS[2]),
    sellerName: 'DeskTech',
    sellerRating: 4.7,
  },
  {
    title: 'Framed Antique Portrait Print',
    category: 'Art & Antiques',
    condition: 'Used',
    description:
      'Gilt-framed portrait print from the early 1900s, glass intact, frame with light wear at the corners. 42 x 34cm including the frame. Ready to hang.',
    images: [img('1771797573259-263e2f21d152')],
    listingType: 'auction',
    startingBid: 90,
    bidIncrement: 10,
    currentBid: 110,
    bidsCount: 4,
    auctionEndDate: at(DEMO_END_HOURS[3]),
    sellerName: 'AtticFinds',
    sellerRating: 4.6,
  },
  {
    title: 'Stoneware Dinner Set, 8 Pieces',
    category: 'Home & Furniture',
    condition: 'New',
    description:
      'Glazed stoneware plates and bowls in a blue-grey finish, made in a small studio. Eight pieces in total, dishwasher safe, no chips or cracks.',
    images: [img('1578749556568-bc2c40e68b61')],
    listingType: 'auction',
    startingBid: 60,
    bidIncrement: 10,
    auctionEndDate: at(DEMO_END_HOURS[4]),
    sellerName: 'KilnAndClay',
    sellerRating: 4.9,
  },
  {
    title: 'Road Bike, 56cm Steel Frame',
    category: 'Sports & Outdoors',
    condition: 'Used',
    description:
      'Steel frame road bike, 56cm, recently serviced with new tyres, chain and bar tape. 2x10 gearing, rim brakes. A few paint chips on the top tube.',
    images: [img('1485965120184-e220f721d03e')],
    listingType: 'auction',
    startingBid: 650,
    bidIncrement: 50,
    auctionEndDate: at(DEMO_END_HOURS[5]),
    sellerName: 'CityCycles',
    sellerRating: 4.5,
  },
  {
    title: '35mm SLR Camera with Two Lenses',
    category: 'Collectibles',
    condition: 'Refurbished',
    description:
      'Fully serviced SLR body with a 50mm and a 135mm lens. New light seals, shutter speeds checked. Lenses are clean with no fungus or haze.',
    images: [img('1516035069371-29a1b244cc32')],
    listingType: 'auction',
    startingBid: 120,
    bidIncrement: 10,
    auctionEndDate: at(DEMO_END_HOURS[6]),
    sellerName: 'RetroLens',
    sellerRating: 4.9,
  },
  {
    title: 'Upholstered Armchair',
    category: 'Home & Furniture',
    condition: 'Used',
    description:
      'Cream fabric armchair on turned legs. Solid frame, no wobble, fabric cleaned. One small mark on the back that does not show when placed against a wall.',
    images: [img('1567538096630-e0c55bd6374c')],
    listingType: 'auction',
    startingBid: 140,
    bidIncrement: 20,
    auctionEndDate: at(DEMO_END_HOURS[7]),
    sellerName: 'SecondStory',
    sellerRating: 4.4,
  },
  {
    title: 'Noise-Cancelling Headphones',
    category: 'Electronics',
    condition: 'Like new',
    description:
      'Over-ear noise-cancelling headphones with the case and cable. Used for a few months, pads in good condition, firmware up to date.',
    images: [img('1583394838336-acd977736f90')],
    listingType: 'fixed',
    fixedPrice: 240,
    sellerName: 'DeskTech',
    sellerRating: 4.7,
  },
  {
    title: 'Leather Shoulder Bag',
    category: 'Fashion & Apparel',
    condition: 'Used',
    description:
      'Black leather shoulder bag with a chain strap and quilted front. Interior lining clean, hardware with light scratches. Dust bag included.',
    images: [img('1548036328-c9fa89d128fa')],
    listingType: 'fixed',
    fixedPrice: 210,
    sellerName: 'WardrobeClear',
    sellerRating: 4.6,
  },
  {
    title: 'Automatic Dive Watch, 40mm',
    category: 'Jewelry & Watches',
    condition: 'Used',
    description:
      'Automatic movement, 40mm steel case, 200m water resistance. Running about +8 seconds a day. On a rubber strap, original bracelet not included.',
    images: [img('1524805444758-089113d48a6d')],
    listingType: 'fixed',
    fixedPrice: 380,
    sellerName: 'TimelessPieces',
    sellerRating: 4.8,
  },
  {
    title: 'Navy Canvas Backpack',
    category: 'Fashion & Apparel',
    condition: 'New',
    description:
      'Waxed canvas backpack with a padded 15-inch laptop sleeve and two front pockets. Water resistant, never used, tags still on.',
    images: [img('1553062407-98eeb64c6a62')],
    listingType: 'fixed',
    fixedPrice: 75,
    sellerName: 'WardrobeClear',
    sellerRating: 4.6,
  },
];

const demoRequests = [
  {
    title: 'Sony A7III Mirrorless Camera',
    category: 'Electronics',
    specs:
      'Looking for a used A7III in good condition, ideally with the original box and a spare battery. Shutter count under 50k.',
    minBudget: 1500,
    maxBudget: 1900,
    urgency: 'days',
    offersCount: 3,
  },
  {
    title: 'Vintage Rangefinder, working',
    category: 'Collectibles',
    specs:
      'After a 35mm rangefinder that actually shoots: working meter, clean glass, no fungus. Cosmetic wear is fine.',
    minBudget: 400,
    maxBudget: 900,
    urgency: 'week',
    offersCount: 1,
  },
  {
    title: 'Retro high-top sneakers, US 10',
    category: 'Fashion & Apparel',
    specs: 'Size US 10, red and white colourway preferred. Used is fine as long as the soles are intact.',
    minBudget: 100,
    maxBudget: 260,
    urgency: 'flexible',
    offersCount: 5,
  },
  {
    title: 'Gaming PC with an RTX 4070',
    category: 'Electronics',
    specs:
      'Full build wanted: RTX 4070, 32GB RAM, 1TB NVMe. Prefer collection in Cairo so I can test it before paying.',
    minBudget: 900,
    maxBudget: 1300,
    urgency: 'today',
    offersCount: 0,
  },
  {
    title: 'Solid wood writing desk',
    category: 'Home & Furniture',
    specs: 'Around 120cm wide, solid wood rather than veneer. Happy to refinish it myself if the frame is sound.',
    minBudget: 150,
    maxBudget: 400,
    urgency: 'week',
    offersCount: 2,
  },
];

// When every demo auction has ended, the demo marketplace has nothing left to
// show. Roll the schedule forward once, so a fresh visit always has live
// auctions. Nothing is touched while at least one demo auction is still running.
async function refreshDemoAuctions() {
  const demoAuctions = await Ad.find({ demo: true, listingType: 'auction' }).sort({ createdAt: 1 });

  if (demoAuctions.length === 0) return;
  const now = Date.now();
  const anyLive = demoAuctions.some((ad) => ad.auctionEndDate && ad.auctionEndDate.getTime() > now);
  if (anyLive) return;

  await Ad.bulkWrite(
    demoAuctions.map((ad, index) => ({
      updateOne: {
        filter: { _id: ad._id },
        update: {
          $set: {
            auctionEndDate: new Date(now + DEMO_END_HOURS[index % DEMO_END_HOURS.length] * HOUR),
          },
        },
      },
    })),
  );
  console.log(`Demo auctions had all ended; moved ${demoAuctions.length} end dates forward.`);
}

async function seedDatabase() {
  const adCount = await Ad.countDocuments();
  if (adCount === 0) {
    await Ad.insertMany(demoAds.map((ad) => ({ ...ad, demo: true })));
    console.log(`Seeded ${demoAds.length} sample listings`);
  }

  const requestCount = await Request.countDocuments();
  if (requestCount === 0) {
    await Request.insertMany(demoRequests.map((request) => ({ ...request, demo: true })));
    console.log(`Seeded ${demoRequests.length} sample requests`);
  }

  await refreshDemoAuctions();

  // No default admin: a hardcoded password in a public repo is an open door.
  // Set ADMIN_EMAIL and ADMIN_PASSWORD in the environment to create the first one.
  const adminExists = await User.findOne({ role: 'admin' });
  if (!adminExists) {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    if (email && password) {
      await User.create({ name: 'Admin', email, password, role: 'admin' });
      console.log(`Admin account created for ${email}`);
    } else {
      console.log('No admin account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD to create one.');
    }
  }
}

module.exports = seedDatabase;
