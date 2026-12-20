# Mazadly

An auction marketplace. List an item, run a timed auction, bid against other people, or post a "wanted" request and let sellers send you offers.

React + TypeScript on the front end, Node/Express + MongoDB on the back end, JWT auth, and an admin panel.

## Status

Runs end to end: the API is deployed as a Vercel function and the front end is a static build on the same domain (https://grad-project-olive.vercel.app). The deployment needs `MONGODB_URI` set to a live MongoDB database before it can serve data; without it `/api/*` answers 503.

Browsing is public: the marketplace, listing pages and the request board work without an account. An account is only needed to bid, list an item, post a request or send an offer.

## Pages

| Route | What it is |
| --- | --- |
| `/` | Landing page: featured auction, closing soon, fixed price, open requests, how it works |
| `/marketplace` | All listings with search, category filter, type filter and sort (`?q=`, `?category=`, `?type=auction|fixed`, `?sort=ending|newest|price-asc|price-desc`) |
| `/listing/:id` | One listing: gallery, price or current bid, countdown, bid form, seller, description |
| `/requests` | Request board with search, category filter and sort |
| `/post-ad`, `/request-product`, `/offer-item/:id`, `/account` | Signed-in flows |
| `/sign-in`, `/sign-up` | Authentication |
| `/admin` | Admin panel (admin role only) |

## Features

- **Timed auctions** with a starting bid, a bid increment and an end date. Bids are validated on the server: the listing must be active, the auction must not have ended, and the amount must be at least the current bid plus the increment.
- **Fixed-price listings** (`listingType: "fixed"`). Listing only, there is no checkout yet.
- **Wanted requests.** Post what you need with a budget range and an urgency, sellers send offers, and the owner accepts or rejects them.
- **Accounts.** Register, sign in, edit your profile. Passwords are hashed with bcrypt, sessions use a 7-day JWT.
- **Notifications** for a bid you placed, a bid on your listing, and an offer on your request.
- **Admin panel** at `/admin`: stats, plus management of ads, bids, requests and users.
- **Public browsing.** Every listing and the request board are readable without an account; bidding, listing and offering need one.
- **Search, filters and sort.** Server-side search over title, description and category, category and listing-type filters, and four sort orders.
- **Demo data.** On first start the API seeds 12 sample listings and 5 sample requests if the database is empty. They are tagged `demo: true`. When every demo auction has ended, the seed rolls their end dates forward once so a fresh visit still has live auctions.

## Tech stack

| Layer | Used |
| --- | --- |
| Front end | React 19, Vite 6, TypeScript 5.7, Tailwind CSS 4, React Router 7 |
| API | Node.js, Express 4, Mongoose 8 |
| Database | MongoDB (Atlas free tier works) |
| Auth | JSON Web Tokens, bcryptjs |
| Images | Cloudinary (the API has a multipart upload endpoint; the form currently sends base64) |
| Hardening | helmet, express-rate-limit, CORS allowlist |

## Project layout

```
back-end/            Express API
  config/            database and Cloudinary setup
  controllers/       request handlers
  middleware/        JWT verification and admin guard
  models/            Mongoose schemas: User, Ad, Bid, Request, Notification
  routes/            endpoint definitions
  utils/             demo data seeding
src/
  app/               router and app shell
  features/          auctions, requests, auth, admin, common UI
  shared/            API client, auth and app contexts, helpers
```

## Running it locally

You need Node 18+, a MongoDB database, and a Cloudinary account if you want image uploads. Both have free tiers.

### 1. API

```bash
cd back-end
cp .env.example .env      # fill in the values
npm install
npm run dev               # http://localhost:5000
```

Generate a signing secret with `openssl rand -hex 32` and put it in `JWT_SECRET`. The server refuses to start without one.

On first start it seeds demo listings and requests when the database is empty. To create the first admin, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` before starting; no admin account exists by default.

### 2. Front end

```bash
npm install
npm run dev               # http://localhost:5173
```

Vite proxies `/api` to `http://localhost:5000`, so both servers just need to be running. For a build that talks to a different API host, set `VITE_API_URL` before `npm run build`. Leave it unset when the front end and the API are served from the same deployment, which is what the Vercel setup below does.

## Environment variables

| Variable | Where | What it is |
| --- | --- | --- |
| `MONGODB_URI` | back end | MongoDB connection string |
| `JWT_SECRET` | back end | Token signing secret. Required. |
| `PORT` | back end | API port, default 5000 |
| `CORS_ORIGIN` | back end | Comma-separated list of allowed browser origins |
| `CLOUDINARY_CLOUD_NAME` | back end | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | back end | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | back end | Cloudinary API secret |
| `ADMIN_EMAIL` | back end | Optional. Creates the first admin on an empty database. |
| `ADMIN_PASSWORD` | back end | Optional. Password for that admin, minimum 8 characters. |
| `VITE_API_URL` | front end | API base URL for production builds |

`.env` is git-ignored. Only `.env.example` with placeholders is committed.

## Deploy on Vercel

The repository deploys as a single Vercel project: the Vite build becomes the static site, and `api/index.js` runs the Express app as a serverless function, so `/api/*` and the pages share one domain. `vercel.json` holds the build and the rewrites.

1. Import the repository in Vercel. The defaults in `vercel.json` are enough; do not set an output directory or a framework preset by hand.
2. Add these environment variables for Production and Preview:
   `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `CORS_ORIGIN` set to the deployment's own origin. Leave `VITE_API_URL` unset so the front end calls `/api` on the same host.
3. Deploy. The first request may take a few seconds while the function connects to MongoDB.
4. Seed the empty database once, from a machine with the same `MONGODB_URI`:

```bash
cd back-end
npm ci
MONGODB_URI="..." npm run seed
```

The seed is safe to re-run: it only fills collections that are empty, and it creates no admin unless `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set.

## API

`auth` means the request needs `Authorization: Bearer <token>`. `admin` also needs `role: "admin"`.

| Method | Path | Access | What it does |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public | Create an account, returns a token |
| POST | `/api/auth/login` | public | Sign in, returns a token |
| GET | `/api/auth/me` | auth | Current user |
| PUT | `/api/auth/profile` | auth | Update name or email |
| GET | `/api/ads` | public | Active listings (`q`, `category`, `listingType`, `sort`, `page`, `limit`, `includeEnded`). Ended auctions are hidden unless `includeEnded=true`. |
| GET | `/api/ads/:id` | public | One ad |
| POST | `/api/ads` | auth | Create a listing (multipart, up to 5 images) |
| POST | `/api/ads/:id/bids` | auth | Place a bid |
| GET | `/api/bids/mine` | auth | Your bids with live status |
| GET | `/api/requests` | public | Active wanted requests |
| GET | `/api/requests/mine` | auth | Your own requests, any status |
| GET | `/api/requests/:id` | public | One request |
| POST | `/api/requests` | auth | Post a wanted request |
| PUT | `/api/requests/:id` | auth | Edit your request |
| DELETE | `/api/requests/:id` | auth | Delete your request |
| POST | `/api/requests/:id/offers` | auth | Send an offer |
| PUT | `/api/requests/:id/offers/:offerId/accept` | auth | Accept an offer (owner only) |
| PUT | `/api/requests/:id/offers/:offerId/reject` | auth | Reject an offer (owner only) |
| GET | `/api/notifications` | auth | Your latest 20 notifications |
| POST | `/api/notifications` | auth | Create a notification for yourself |
| PATCH | `/api/notifications/read-all` | auth | Mark all as read |
| GET | `/api/admin/stats` | admin | Counts for the dashboard |
| GET/PUT/DELETE | `/api/admin/ads`, `/bids`, `/requests`, `/users` | admin | Manage records |
| GET | `/api/health` | public | Health check |

## Data model

- **User** - name, email (unique), bcrypt password, `role` (`user` or `admin`), `isActive`.
- **Ad** - title, category, description, condition, images, `listingType`, price fields, auction end date, current bid, bids count, status, owner.
- **Bid** - ad reference, amount, bidder name, bidder.
- **Request** - title, category, specs, budget range, currency, urgency, visibility, embedded offers (price, note, status), owner.
- **Notification** - user, text, type, read flag, related ad.

## Security notes

- Passwords are hashed with bcrypt; minimum length is 8.
- Tokens are signed with `JWT_SECRET` and expire in 7 days. A missing secret stops the server instead of falling back to a default.
- Personal endpoints (`/bids/mine`, `/requests/mine`, `/notifications`) take the user from the verified token, never from a query parameter.
- Login and registration are rate limited to 20 attempts per 15 minutes per IP.
- CORS only accepts the origins listed in `CORS_ORIGIN`.
- `helmet` sets security headers, uploads are limited to 5 images per listing and to jpg/jpeg/png/webp.
- No secrets in the repository: `.env` is ignored and the example file holds placeholders only.

## Roadmap

- [ ] Point `MONGODB_URI` at a free MongoDB Atlas M0 cluster so the deployment serves data
- [ ] API tests (Jest + supertest + in-memory MongoDB) for auth, bidding rules, offers and the access rules above
- [ ] Send listing photos through the Cloudinary upload endpoint instead of base64 in the request body
- [ ] Auction close job that marks listings sold or expired and notifies the winner
- [ ] Checkout for fixed-price listings (there is no payment step today)
- [ ] Messaging between buyer and seller
- [ ] Block sellers from bidding on their own listing
- [ ] Bring the post-ad and request wizards onto the same interface tokens as the marketplace
