// The authorization rules themselves. These are the guards an IDOR would have
// to get past, so they are tested against documents shaped the way the
// controllers receive them.
const test = require('node:test');
const assert = require('node:assert');
const {
  isOwner, canManageAd, canBidOnAd, canManageRequest, canRespondToOffers,
  canOfferOnRequest, canSeeOffers, isParticipant, canChangeUser,
} = require('../policies/access');

const SELLER = { _id: '65f000000000000000000001', role: 'user', name: 'Seller' };
const OTHER = { _id: '65f000000000000000000002', role: 'user', name: 'Someone else' };
const ADMIN = { _id: '65f000000000000000000003', role: 'admin', name: 'Admin' };

const ad = { _id: '65f0000000000000000000a1', createdBy: SELLER._id };
const sampleAd = { _id: '65f0000000000000000000a2' };
const request = { _id: '65f0000000000000000000b1', createdBy: SELLER._id, offers: [] };

test('isOwner compares ids, not object identity', () => {
  assert.strictEqual(isOwner(SELLER, SELLER._id), true);
  assert.strictEqual(isOwner(SELLER, { _id: SELLER._id }), true);
  assert.strictEqual(isOwner(SELLER, OTHER._id), false);
  assert.strictEqual(isOwner(null, SELLER._id), false);
  assert.strictEqual(isOwner(SELLER, null), false);
});

test('a listing can only be managed by its seller or an admin', () => {
  assert.strictEqual(canManageAd(SELLER, ad), true);
  assert.strictEqual(canManageAd(OTHER, ad), false, 'another user must not manage the listing');
  assert.strictEqual(canManageAd(ADMIN, ad), true);
  assert.strictEqual(canManageAd(OTHER, sampleAd), false, 'a sample listing has no owner to act as');
});

test('a seller cannot bid on their own listing, and anyone else can', () => {
  assert.strictEqual(canBidOnAd(SELLER, ad), false);
  assert.strictEqual(canBidOnAd(OTHER, ad), true);
  assert.strictEqual(canBidOnAd(OTHER, sampleAd), true);
});

test('a request can only be edited or deleted by its buyer, or an admin', () => {
  assert.strictEqual(canManageRequest(SELLER, request), true);
  assert.strictEqual(canManageRequest(OTHER, request), false);
  assert.strictEqual(canManageRequest(ADMIN, request), true);
});

test('only the buyer answers offers, and an admin cannot do it for them', () => {
  assert.strictEqual(canRespondToOffers(SELLER, request), true);
  assert.strictEqual(canRespondToOffers(OTHER, request), false);
  assert.strictEqual(canRespondToOffers(ADMIN, request), false, 'accepting a commercial offer is the buyer\'s decision');
});

test('a seller cannot offer on their own request', () => {
  assert.strictEqual(canOfferOnRequest(SELLER, request), false);
  assert.strictEqual(canOfferOnRequest(OTHER, request), true);
});

test('the offer list is private to the buyer and admins', () => {
  assert.strictEqual(canSeeOffers(SELLER, request), true);
  assert.strictEqual(canSeeOffers(ADMIN, request), true);
  assert.strictEqual(canSeeOffers(OTHER, request), false);
  assert.strictEqual(canSeeOffers(null, request), false, 'an anonymous visitor never sees offers');
});

test('a conversation is readable only by its two participants', () => {
  const conversation = { participants: [SELLER._id, OTHER._id] };
  assert.strictEqual(isParticipant(SELLER, conversation), true);
  assert.strictEqual(isParticipant(OTHER, conversation), true);
  assert.strictEqual(isParticipant(ADMIN, conversation), false, 'an admin is not a participant');
  assert.strictEqual(isParticipant(null, conversation), false);
  assert.strictEqual(isParticipant(SELLER, { participants: [] }), false);
  assert.strictEqual(isParticipant(SELLER, null), false);
});

test('a populated participant list still matches by id', () => {
  const conversation = { participants: [{ _id: SELLER._id, name: 'Seller' }, { _id: OTHER._id, name: 'Other' }] };
  assert.strictEqual(isParticipant(SELLER, conversation), true);
  assert.strictEqual(isParticipant(ADMIN, conversation), false);
});

test('the last admin cannot be demoted', () => {
  assert.strictEqual(canChangeUser(ADMIN, ADMIN, 1), false, 'the only admin cannot demote themselves');
  assert.strictEqual(canChangeUser(ADMIN, { _id: OTHER._id, role: 'admin' }, 1), false);
  assert.strictEqual(canChangeUser(ADMIN, { _id: OTHER._id, role: 'admin' }, 2), true);
  assert.strictEqual(canChangeUser(OTHER, { _id: ADMIN._id, role: 'admin' }, 2), false);
});
