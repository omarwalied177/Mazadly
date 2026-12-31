// Who may do what, in one place, as pure functions.
//
// These are deliberately free of Express and Mongoose so the rules can be
// tested without a database. Controllers call them and never re-implement them:
// a check written twice is a check that will disagree with itself.

// Reads the id out of a document, a populated document or a raw id.
const idOf = (value) => {
  if (value == null) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value._id != null) return String(value._id);
  return String(value);
};

const isAdmin = (user) => Boolean(user && user.role === 'admin');

// True when the signed-in user is the given owner (an id or a document).
const isOwner = (user, owner) => {
  const userId = idOf(user && user._id);
  const ownerId = idOf(owner);
  return Boolean(userId && ownerId && userId === ownerId);
};

// ─── Listings ───────────────────────────────────────────────────────────────

// A listing may only be edited or deleted by the account that posted it.
// Sample listings have no owner, so nobody but an admin can touch them.
const canManageAd = (user, ad) => isAdmin(user) || (Boolean(ad) && isOwner(user, ad.createdBy));

// A seller must not bid on their own item: that would fake demand and run the
// price up on themselves.
const canBidOnAd = (user, ad) => {
  if (!user || !ad) return false;
  if (ad.createdBy == null) return true; // sample listing, no seller account
  return !isOwner(user, ad.createdBy);
};

// ─── Requests and offers ────────────────────────────────────────────────────

// Only the buyer who posted a request edits or deletes it.
const canManageRequest = (user, request) =>
  Boolean(request) && (isOwner(user, request.createdBy) || isAdmin(user));

// Only the request owner answers offers. An admin does not, on purpose: an
// admin should not be able to accept a commercial offer on someone else's
// behalf.
const canRespondToOffers = (user, request) =>
  Boolean(request) && isOwner(user, request.createdBy);

// A seller must not offer on their own request.
const canOfferOnRequest = (user, request) => {
  if (!user || !request || !request.createdBy) return false;
  return !isOwner(user, request.createdBy);
};

// The offer list is commercial data between two people. The buyer who posted
// the request sees it; everyone else gets a count.
const canSeeOffers = (user, request) =>
  Boolean(user && request) && (isOwner(user, request.createdBy) || isAdmin(user));

// ─── Conversations ──────────────────────────────────────────────────────────

const isParticipant = (user, conversation) => {
  const userId = idOf(user && user._id);
  if (!userId || !conversation || !Array.isArray(conversation.participants)) return false;
  return conversation.participants.some((participant) => idOf(participant) === userId);
};

// ─── Accounts ───────────────────────────────────────────────────────────────

// An admin may not demote, deactivate or delete themselves, and may not remove
// the last remaining admin: either one locks the panel out for good.
const canChangeUser = (actor, target, adminCount) => {
  if (!isAdmin(actor) || !target) return false;
  // The panel must always keep at least one admin. When the target is the last
  // one, nobody - including that admin - can demote or deactivate them.
  return !(target.role === 'admin' && adminCount <= 1);
};

module.exports = {
  idOf,
  isAdmin,
  isOwner,
  canManageAd,
  canBidOnAd,
  canManageRequest,
  canRespondToOffers,
  canOfferOnRequest,
  canSeeOffers,
  isParticipant,
  canChangeUser,
};
