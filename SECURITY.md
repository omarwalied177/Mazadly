# Security

What this project enforces, where the code enforces it, and what it does not
cover. Last reviewed 2026-12-31.

## Reporting

If you find a hole, open a private security advisory on the repository rather
than a public issue.

## Access control

- Every route that needs a caller runs `protect` (`back-end/middleware/auth.js`).
  `back-end/test/routes.test.js` probes every route without a token: anything
  that does not answer 401 is public, and that list is written down in the test.
  A new unauthenticated route fails the suite.
- Ownership rules live in `back-end/policies/access.js` as pure functions, and
  the controllers call them rather than checking inline:
  - a listing is edited or deleted by its seller, or by an admin;
  - a request is edited or deleted by the buyer who posted it, or by an admin;
  - offers are accepted or rejected by the buyer alone - not by an admin, since
    that is a commercial decision;
  - a conversation is readable only by its two participants;
  - the last remaining admin cannot be demoted, deactivated or deleted.
- The offer list on a request is visible to its buyer and to admins. Everyone
  else, including anonymous visitors, gets `offersCount` and no offer rows.
- A seller cannot bid on their own listing or offer on their own request.

## Input

- Write payloads are built field by field in `back-end/policies/input.js`, never
  by spreading `req.body`. `status`, `currentBid`, `bidsCount`, `sellerRating`,
  `watchers`, `demo`, `createdBy` and `sellerName` are server-decided.
- Query strings are parsed flat (`app.set('query parser', 'simple')`), and query
  values are checked with `asString`/`asNumber`, so `?category[$ne]=x` cannot
  arrive as a Mongo operator.
- Uploads are checked by file signature, not by name: `back-end/config/cloudinary.js`
  reads the first bytes of the stream and refuses anything that is not a JPEG,
  PNG or WebP. The base64 path in the post-ad form is checked the same way
  against the decoded bytes. Limit: 8 images, 1.5 MB each.
- Passwords: at least 10 characters, at most 72 bytes (bcrypt ignores the rest),
  at least one letter and one digit. Email addresses are validated and lowercased.

## Authentication

- Passwords hashed with bcrypt, cost 12.
- Tokens are HS256 only (the algorithm is pinned on verify), 7-day expiry, and
  carry a `tokenVersion` that is compared against the user record. Changing a
  password, enabling or disabling 2FA, or calling `POST /api/auth/logout-all`
  retires every token issued before it.
- `JWT_SECRET` must be set and at least 32 characters, or the app refuses to
  start. There is no fallback secret.
- Failed sign-ins are counted per account in the database: five failures lock
  the account for 15 minutes, which holds even when an attacker changes IP. The
  credential endpoints are also rate limited per IP (20 per 15 minutes).
- A sign-in for an address that does not exist still runs a bcrypt comparison,
  so response time does not reveal which addresses are registered.
- Optional TOTP second factor (`back-end/utils/totp.js`, RFC 6238), off by
  default, available to any account and worth turning on for an admin:
  `POST /api/auth/2fa/setup`, then `POST /api/auth/2fa/enable` with a code.
  Sign-in then requires `totp` alongside the password.

## Transport and headers

- The API answers JSON only, with a locked-down CSP (`default-src 'none'`,
  `frame-ancestors 'none'`), HSTS for two years, `nosniff`, and a no-referrer
  policy, set in `back-end/app.js`.
- The static front end gets its own CSP, `X-Frame-Options: DENY`,
  `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and HSTS
  from `vercel.json`.
- CORS is an allowlist from `CORS_ORIGIN`. Requests without an `Origin` header
  (curl, server-to-server) are allowed, which is what the bearer-token model
  expects.

## Rate limiting

`back-end/middleware/rateLimiters.js`: 600 requests per 15 minutes per IP on
`/api`, 60 writes per 15 minutes per IP, and 20 per 15 minutes on sign-in and
registration. Every write is limited, not just the credential endpoints.

## Logging

- Every state change writes an `AuditLog` row (`back-end/utils/audit.js`): actor
  id, action, target id, before/after summary, IP and request id. Ids and field
  names only - no passwords, tokens, emails or message bodies.
- Every request gets a correlation id, returned as `X-Request-Id` and included
  in error responses.
- Production errors return `{ success: false, message, requestId }` and never a
  stack trace. Details go to the server log.

## Secrets

- No secret in the repository. `back-end/.env.example` lists names only, with
  empty values. Configuration comes from the environment (Vercel project
  settings in production).
- The admin account is created only when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are
  set. There is no default admin.
- Sample listings and requests are seeded only when the database is empty, and
  `SEED_DEMO=false` turns that off entirely.

## Known limitations

- The front end keeps the token in `localStorage`, so an XSS bug would leak it.
  The mitigations are the strict CSP, no `dangerouslySetInnerHTML` anywhere, a
  7-day expiry and server-side revocation through `tokenVersion`. Moving to
  httpOnly cookies means adding CSRF protection, and is the next step if this
  ever holds real accounts.
- Rate limits are per instance in memory. Vercel runs several instances, so the
  effective limit is higher than the numbers above. A shared store (Upstash
  Redis) would make them exact; it is not on the free tier this project uses.
- Email verification and password reset need a mail provider, and are not built
  yet. An address is trusted once registered.
- Images are stored on Cloudinary. A file that passes the signature check is
  still served from Cloudinary's domain, not this one.
- Deleting a listing is refused once it has bids, so a bid someone relies on
  cannot be erased by the seller.
