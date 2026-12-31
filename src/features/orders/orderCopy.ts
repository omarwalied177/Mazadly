import type { ApiOrder, OrderStatus, PaymentMethod } from "../../shared/api/orders";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  awaiting_payment: "Awaiting payment",
  paid: "Paid",
  shipped: "Shipped",
  received: "Received",
  cancelled: "Cancelled",
};

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  instapay: "InstaPay transfer",
  cash_on_delivery: "Cash on delivery",
};

// What this person can do next, in the order the deal runs. The server checks
// the same rules; this only decides which buttons exist, never whether the move
// is allowed.
export function nextActions(
  order: ApiOrder,
  viewerId: string | undefined,
  isAdmin: boolean,
): { status: OrderStatus; label: string; primary?: boolean }[] {
  const isBuyer = Boolean(viewerId) && order.buyer === viewerId;
  const isSeller = Boolean(viewerId) && order.seller === viewerId;
  const actions: { status: OrderStatus; label: string; primary?: boolean }[] = [];

  if (order.status === "awaiting_payment") {
    if (isSeller || isAdmin) actions.push({ status: "paid", label: "Money received", primary: true });
    if (isBuyer || isSeller || isAdmin) actions.push({ status: "cancelled", label: "Cancel this order" });
  }
  if (order.status === "paid" && (isSeller || isAdmin)) {
    actions.push({ status: "shipped", label: "Mark as shipped", primary: true });
    actions.push({ status: "cancelled", label: "Cancel this order" });
  }
  if (order.status === "shipped" && (isBuyer || isAdmin)) {
    actions.push({ status: "received", label: "I received it", primary: true });
  }

  return actions;
}

// The honest payment instructions. The application never takes the money, so
// this says who pays whom and what the app records.
export function paymentLines(method: PaymentMethod): string[] {
  if (method === "cash_on_delivery") {
    return [
      "Pay the courier in cash when the parcel arrives.",
      "The seller marks the order paid once the courier hands over the money, then ships it if they have not already.",
    ];
  }
  return [
    "Send the amount to the seller's InstaPay address. Ask them for it by message before you send anything; it is not stored here.",
    "The seller marks the order paid when the money arrives. Until then, either side can cancel.",
  ];
}
