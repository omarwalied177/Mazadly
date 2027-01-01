const mongoose = require('mongoose');

// An order is the record of one buyer agreeing to buy one listing. It is not a
// payment: no money passes through this application. The status is what the two
// people involved agree happened, in order, and it is the only thing the app
// stores about the deal.
const ORDER_STATUSES = ['awaiting_payment', 'paid', 'shipped', 'received', 'cancelled'];

const orderSchema = new mongoose.Schema({
  ad: { type: mongoose.Schema.Types.ObjectId, ref: 'Ad', required: true },
  // Copied at the moment of the order, so a later edit to the listing cannot
  // rewrite what someone agreed to buy or what it cost.
  listingTitle: { type: String, required: true, maxlength: 80 },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  kind: { type: String, enum: ['fixed', 'auction'], required: true },
  amount: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ORDER_STATUSES, default: 'awaiting_payment' },
  // How the buyer says they will pay. The app never sees the money.
  paymentMethod: { type: String, enum: ['instapay', 'cash_on_delivery'], required: true },
  shipping: {
    name: { type: String, required: true, maxlength: 80 },
    phone: { type: String, required: true, maxlength: 24 },
    city: { type: String, required: true, maxlength: 60 },
    address: { type: String, required: true, maxlength: 300 },
    note: { type: String, maxlength: 300 },
  },
  // The buyer's verdict, once and only once the order reached 'received'. It is
  // about the seller, not the item: it is what the next stranger reads before
  // deciding to send money.
  rating: {
    score: { type: Number, min: 1, max: 5 },
    comment: { type: String, maxlength: 280 },
    at: { type: Date },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  // One line per status change: who moved it and when. The audit log records
  // the same thing; this copy is what the two people can see on the order.
  timeline: [{
    status: { type: String, enum: ORDER_STATUSES, required: true },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  }],
}, { timestamps: true });

orderSchema.index({ buyer: 1, createdAt: -1 });
orderSchema.index({ seller: 1, createdAt: -1 });
orderSchema.index({ ad: 1, status: 1 });

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
module.exports.ORDER_STATUSES = ORDER_STATUSES;
