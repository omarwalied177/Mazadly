// What a client is allowed to write. The mass-assignment cases here are the
// ones that let a seller set their own price history or fake a rating.
const test = require('node:test');
const assert = require('node:assert');
const {
  adInput, requestInput, sanitizeImages, passwordProblem, emailProblem, asString, asNumber,
} = require('../policies/input');

// A real PNG header (signature plus the start of the IHDR chunk).
const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);
const PNG_DATA_URL = `data:image/png;base64,${PNG_BYTES.toString('base64')}`;

test('a listing payload cannot set fields the server owns', () => {
  const { value } = adInput({
    title: 'A camera',
    listingType: 'auction',
    startingBid: '100',
    condition: 'Used',
    images: [PNG_DATA_URL],
    // Everything below is a privilege escalation if it lands.
    currentBid: 1,
    bidsCount: 0,
    sellerRating: 5,
    watchers: 9000,
    status: 'sold',
    demo: true,
    createdBy: '65f000000000000000000099',
    sellerName: 'Somebody Else',
    _id: '65f0000000000000000000ff',
  });

  assert.strictEqual(value.title, 'A camera');
  assert.strictEqual(value.startingBid, 100);
  for (const field of ['currentBid', 'bidsCount', 'sellerRating', 'watchers', 'status', 'demo', 'createdBy', 'sellerName', '_id']) {
    assert.strictEqual(value[field], undefined, `${field} must not be settable by the client`);
  }
});

test('a listing needs a grade from the list and at least one photo', () => {
  const base = {
    title: 'A camera',
    listingType: 'fixed',
    fixedPrice: 100,
    images: [PNG_DATA_URL],
  };

  const graded = adInput({ ...base, condition: 'like new' });
  assert.strictEqual(graded.value.condition, 'Like New');

  assert.ok(adInput({ ...base, condition: 'excellent' }).error, 'a made-up grade is refused');
  assert.ok(adInput({ ...base }).error, 'a missing grade is refused');
  assert.ok(adInput({ ...base, condition: 'Used', images: [] }).error, 'a listing with no photo is refused');
  assert.ok(adInput({ ...base, condition: 'Used', images: undefined }).error);
});

test('a request payload cannot set its own status or offers', () => {
  const { value } = requestInput({
    title: 'Need a desk',
    minBudget: '100',
    maxBudget: '200',
    status: 'fulfilled',
    offers: [{ price: 1, status: 'accepted' }],
    createdBy: '65f000000000000000000099',
    offersCount: 7,
  });
  assert.strictEqual(value.minBudget, 100);
  assert.strictEqual(value.status, undefined);
  assert.strictEqual(value.offers, undefined);
  assert.strictEqual(value.createdBy, undefined);
});

test('a file renamed to .png is refused', () => {
  // "MZ" is a Windows executable, base64 encoded and labelled as an image.
  const exe = Buffer.from('MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00\xff\xff', 'binary');
  const disguised = `data:image/png;base64,${exe.toString('base64')}`;
  assert.match(sanitizeImages([disguised]).error, /not a real image/);

  // A PDF renamed the same way.
  const pdf = Buffer.from('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n', 'binary');
  assert.ok(sanitizeImages([`data:image/jpeg;base64,${pdf.toString('base64')}`]).error);
});

test('a real image passes, and its declared type must match its bytes', () => {
  assert.deepStrictEqual(sanitizeImages([PNG_DATA_URL]).images, [PNG_DATA_URL]);
  assert.match(sanitizeImages([PNG_DATA_URL.replace('image/png', 'image/jpeg')]).error, /does not match/);
  assert.deepStrictEqual(sanitizeImages(['https://res.cloudinary.com/demo/a.jpg']).images,
    ['https://res.cloudinary.com/demo/a.jpg']);
});

test('image lists are bounded and links must be https', () => {
  assert.match(sanitizeImages(new Array(9).fill('https://a.example/b.jpg')).error, /At most 8/);
  assert.ok(sanitizeImages(['http://a.example/b.jpg']).error, 'plain http is refused');
  assert.ok(sanitizeImages(['javascript:alert(1)']).error);
  assert.ok(sanitizeImages([{ $ne: null }]).error);
});

test('query values that are not strings are dropped', () => {
  assert.strictEqual(asString({ $ne: null }), undefined);
  assert.strictEqual(asString(['a']), undefined);
  assert.strictEqual(asString('  camera  '), 'camera');
  assert.strictEqual(asNumber({ $gt: 0 }), undefined);
  assert.strictEqual(asNumber('42'), 42);
});

test('passwords have a floor, a ceiling and two character classes', () => {
  assert.ok(passwordProblem('short1'));
  assert.ok(passwordProblem('alllettersonly'));
  assert.ok(passwordProblem('12345678901'));
  assert.ok(passwordProblem('a1'.repeat(40)), 'bcrypt ignores everything past 72 bytes');
  assert.strictEqual(passwordProblem('correcthorse7'), null);
  assert.ok(passwordProblem({ $ne: null }));
});

test('emails are validated before they reach the database', () => {
  assert.ok(emailProblem('not-an-email'));
  assert.ok(emailProblem({ $ne: null }));
  assert.strictEqual(emailProblem('omar@example.com'), null);
});
