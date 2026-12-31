// What a client is allowed to put into a document.
//
// Every write path builds its payload from these helpers instead of spreading
// req.body into a model. Spreading the body is how a caller sets fields it does
// not own: status, currentBid, sellerRating, demo, createdBy.

const MAX_IMAGES = 8;
const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;
const MAX_IMAGE_URL_LENGTH = 2048;

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

// Query values arrive as strings, arrays or nested objects (Express parses
// `?a[b]=c`). Only a string is ever a legitimate filter, so anything else is
// dropped rather than handed to Mongo, where `{$ne: null}` would run as an
// operator.
const asString = (value, maxLength = 200) => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLength);
};

// Free text a person typed. Too long is an error the caller can report, not a
// silent cut in the middle of someone's sentence.
const asText = (value, maxLength, label = 'That field') => {
  if (value === undefined || value === null || value === '') return { value: undefined };
  if (typeof value !== 'string') return { error: `${label} must be text` };
  const trimmed = value.trim();
  if (!trimmed) return { value: undefined };
  if (trimmed.length > maxLength) return { error: `${label} is limited to ${maxLength} characters` };
  return { value: trimmed };
};

const asNumber = (value) => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
};

const asBoolean = (value) => {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
};

// Copies only the named keys that are present and not undefined.
const pick = (source, keys) => {
  const out = {};
  if (!isPlainObject(source)) return out;
  keys.forEach((key) => {
    if (source[key] !== undefined) out[key] = source[key];
  });
  return out;
};

const isHttpsUrl = (value) => {
  if (typeof value !== 'string' || value.length > MAX_IMAGE_URL_LENGTH) return false;
  if (!/^https:\/\/[^\s"'<>\\]+$/i.test(value)) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
};

const DATA_URL = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/;

// File signatures, checked on the decoded bytes. A file named .png that starts
// with "MZ" (a Windows executable) or "%PDF" is not an image.
const matchesSignature = (buffer) => {
  if (!buffer || buffer.length < 12) return false;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpeg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return false;
};

// Returns { images } or { error }. Each entry is either an https URL or a
// data URL whose header and magic bytes both say it is a real image.
const sanitizeImages = (value) => {
  if (value == null) return { images: [] };

  let list = value;
  if (typeof list === 'string') list = list ? [list] : [];
  if (!Array.isArray(list)) return { error: 'Images must be a list' };
  if (list.length > MAX_IMAGES) return { error: `At most ${MAX_IMAGES} images are allowed` };

  const images = [];
  for (const entry of list) {
    if (typeof entry !== 'string') return { error: 'Each image must be a URL' };

    if (entry.startsWith('data:')) {
      const match = DATA_URL.exec(entry);
      if (!match) return { error: 'Only JPEG, PNG and WebP images are accepted' };
      const bytes = Buffer.from(match[2], 'base64');
      if (bytes.length === 0) return { error: 'That image is empty' };
      if (bytes.length > MAX_IMAGE_BYTES) return { error: 'Each image must be under 1.5 MB' };
      const signature = matchesSignature(bytes);
      if (!signature) return { error: 'That file is not a real image' };
      if (signature !== match[1]) return { error: 'That image does not match its own file type' };
      images.push(entry);
      continue;
    }

    if (!isHttpsUrl(entry)) return { error: 'Image links must be https URLs' };
    images.push(entry);
  }
  return { images };
};

// ─── Listing payload ────────────────────────────────────────────────────────

const AD_FIELDS = [
  'title', 'category', 'description', 'condition', 'listingType',
  'fixedPrice', 'startingBid', 'bidIncrement', 'auctionEndDate', 'escrowOptIn',
];

// Builds the payload a seller may set. Anything else in the body is dropped:
// currentBid, bidsCount, sellerRating, watchers, status, demo, createdBy and
// sellerName are decided by the server.
const adInput = (body) => {
  const source = pick(body, AD_FIELDS);

  const title = asText(source.title, 80, 'The title');
  if (title.error) return { error: title.error };
  const description = asText(source.description, 1500, 'The description');
  if (description.error) return { error: description.error };

  const out = {
    title: title.value,
    category: asString(source.category, 60),
    description: description.value,
    condition: asString(source.condition, 40),
    listingType: asString(source.listingType, 20),
    fixedPrice: asNumber(source.fixedPrice),
    startingBid: asNumber(source.startingBid),
    bidIncrement: asNumber(source.bidIncrement),
  };

  if (source.auctionEndDate !== undefined) {
    const date = new Date(source.auctionEndDate);
    out.auctionEndDate = Number.isNaN(date.getTime()) ? undefined : date;
  }

  const escrow = asBoolean(source.escrowOptIn);
  if (escrow !== undefined) out.escrowOptIn = escrow;

  const images = sanitizeImages(body && body.images);
  if (images.error) return { error: images.error };
  out.images = images.images;

  return { value: out };
};

// ─── Request payload ────────────────────────────────────────────────────────

const REQUEST_FIELDS = [
  'title', 'category', 'specs', 'minBudget', 'maxBudget',
  'currency', 'urgency', 'referenceImage', 'visibility',
];

const requestInput = (body) => {
  const source = pick(body, REQUEST_FIELDS);

  const title = asText(source.title, 100, 'The title');
  if (title.error) return { error: title.error };
  const specs = asText(source.specs, 1000, 'The description');
  if (specs.error) return { error: specs.error };

  const out = {
    title: title.value,
    category: asString(source.category, 60),
    specs: specs.value,
    minBudget: asNumber(source.minBudget),
    maxBudget: asNumber(source.maxBudget),
    currency: asString(source.currency, 8),
    urgency: asString(source.urgency, 20),
    visibility: asString(source.visibility, 20),
  };

  if (source.referenceImage !== undefined) {
    const images = sanitizeImages([source.referenceImage]);
    if (images.error) return { error: images.error };
    out.referenceImage = images.images[0];
  }

  return { value: out };
};

// ─── Passwords ──────────────────────────────────────────────────────────────

const MIN_PASSWORD = 10;
const MAX_PASSWORD = 72; // bcrypt silently ignores everything past 72 bytes

const passwordProblem = (password) => {
  if (typeof password !== 'string' || password.length === 0) return 'A password is required';
  if (password.length < MIN_PASSWORD) return `Passwords must be at least ${MIN_PASSWORD} characters`;
  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD) return 'That password is too long';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Passwords need at least one letter and one number';
  }
  return null;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const emailProblem = (email) => {
  if (typeof email !== 'string') return 'An email address is required';
  if (email.length > 254) return 'That email address is too long';
  if (!EMAIL.test(email.trim())) return 'That email address is not valid';
  return null;
};

module.exports = {
  isPlainObject,
  asString,
  asText,
  asNumber,
  asBoolean,
  pick,
  isHttpsUrl,
  matchesSignature,
  sanitizeImages,
  adInput,
  requestInput,
  passwordProblem,
  emailProblem,
  MIN_PASSWORD,
  MAX_PASSWORD,
  MAX_IMAGES,
};
