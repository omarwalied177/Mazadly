// Who may do what with an order, as pure functions, for the same reason the
// other policies are pure: one place, tested without a database.
//
// The rule underneath all of it: an order is a deal between two people. The
// seller confirms they were paid and that they shipped; the buyer confirms they
// received it. Nobody can confirm their own side twice, and an admin can move
// any order only to fix a stuck one, never to decide a dispute in private.

const ORDER_STATUSES = ['awaiting_payment', 'paid', 'shipped', 'received', 'cancelled'];

const idOf = (value) => {
  if (value == null) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value._id != null) return String(value._id);
  return String(value);
};

const isAdmin = (user) => Boolean(user && user.role === 'admin');
const isBuyer = (user, order) => Boolean(user && order) && idOf(user._id) === idOf(order.buyer);
const isSeller = (user, order) => Boolean(user && order && order.seller) && idOf(user._id) === idOf(order.seller);

// Buyer, seller and admins. Nobody else, including anyone who can read the
// listing: an order carries a phone number and a home address.
const canSeeOrder = (user, order) => Boolean(user && order) && (isBuyer(user, order) || isSeller(user, order) || isAdmin(user));

// A fixed-price listing can be bought while it is still active, by anyone but
// the seller. The amount comes from the listing, never from the request body.
const canBuyFixed = (user, ad) => {
  if (!user || !ad) return false;
  if (ad.listingType !== 'fixed') return false;
  if (ad.status !== 'active') return false;
  if (ad.createdBy == null) return false; // sample listing: no seller to pay
  return idOf(user._id) !== idOf(ad.createdBy);
};

// An auction can be settled only after it ends, and only by the top bidder.
// `topBid` is the winning bid document, or null when nobody bid.
const canOrderAuction = (user, ad, topBid) => {
  if (!user || !ad || !topBid) return false;
  if (ad.listingType !== 'auction') return false;
  if (!ad.auctionEndDate || new Date(ad.auctionEndDate).getTime() > Date.now()) return false;
  if (topBid.createdBy == null) return false;
  return idOf(user._id) === idOf(topBid.createdBy);
};

// What the buyer owes, decided on the server.
const amountFor = (ad, topBid) => {
  if (!ad) return null;
  if (ad.listingType === 'fixed') return ad.fixedPrice != null ? ad.fixedPrice : null;
  if (topBid && topBid.amount != null) return topBid.amount;
  return ad.currentBid != null ? ad.currentBid : null;
};

// Allowed next statuses, whatever the viewer. A deal runs forward only.
const NEXT_STATUSES = {
  awaiting_payment: ['paid', 'cancelled'],
  paid: ['shipped', 'cancelled'],
  shipped: ['received'],
  received: [],
  cancelled: [],
};

// Who may make which move:
// - the seller confirms the money arrived and that they shipped;
// - the buyer confirms receipt, and may cancel before they have paid;
// - an admin may make any move the graph allows, to unstick an order.
const canMoveOrder = (user, order, next) => {
  if (!user || !order) return false;
  if (!ORDER_STATUSES.includes(next)) return false;
  const allowed = NEXT_STATUSES[order.status] || [];
  if (!allowed.includes(next)) return false;

  if (isAdmin(user)) return true;
  if (isSeller(user, order)) return next === 'paid' || next === 'shipped' || next === 'cancelled';
  if (isBuyer(user, order)) return next === 'received' || (next === 'cancelled' && order.status === 'awaiting_payment');
  return false;
};

// Only the buyer rates, only after they confirmed the item arrived, and only
// once. A seller cannot rate a buyer, and nobody can rate an order that never
// finished.
const canRateOrder = (user, order) => {
  if (!user || !order) return false;
  if (!isBuyer(user, order)) return false;
  if (order.status !== 'received') return false;
  return !(order.rating && order.rating.score);
};

module.exports = {
  canRateOrder,
  ORDER_STATUSES,
  canSeeOrder,
  canBuyFixed,
  canOrderAuction,
  canMoveOrder,
  amountFor,
  NEXT_STATUSES,
};
