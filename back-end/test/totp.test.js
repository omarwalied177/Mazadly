// The TOTP implementation against the RFC 6238 test vectors, so the second
// factor is checked against the spec rather than against itself.
const test = require('node:test');
const assert = require('node:assert');
const {
  hotp, verifyTotp, generateSecret, base32Encode, base32Decode,
} = require('../utils/totp');

const RFC_KEY = Buffer.from('12345678901234567890');
const RFC_SECRET = base32Encode(RFC_KEY);

test('HOTP matches the RFC 4226 vectors', () => {
  assert.strictEqual(hotp(RFC_KEY, 0), '755224');
  assert.strictEqual(hotp(RFC_KEY, 1), '287082');
  assert.strictEqual(hotp(RFC_KEY, 9), '520489');
});

test('TOTP matches the RFC 6238 vectors at 30 second steps', () => {
  // T=59s is counter 1; T=1111111109s is counter 37037036.
  assert.ok(verifyTotp(RFC_SECRET, '287082', { now: 59 * 1000 }));
  assert.ok(verifyTotp(RFC_SECRET, hotp(RFC_KEY, Math.floor(1111111109 / 30)), { now: 1111111109 * 1000 }));
});

test('a code from outside the drift window is refused', () => {
  const now = 1700000000 * 1000;
  const counter = Math.floor(now / 1000 / 30);
  assert.ok(verifyTotp(RFC_SECRET, hotp(RFC_KEY, counter), { now }));
  assert.strictEqual(verifyTotp(RFC_SECRET, hotp(RFC_KEY, counter + 5), { now }), false);
  assert.strictEqual(verifyTotp(RFC_SECRET, 'abcdef', { now }), false);
  assert.strictEqual(verifyTotp(RFC_SECRET, '', { now }), false);
  assert.strictEqual(verifyTotp('not base32 !', '123456', { now }), false);
});

test('generated secrets round-trip and are 160 bits', () => {
  const secret = generateSecret();
  assert.strictEqual(secret.length, 32);
  assert.strictEqual(base32Decode(secret).length, 20);
});
