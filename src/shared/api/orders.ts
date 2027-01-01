import { API_BASE, authHeaders, parseJson } from "./client";

export type OrderStatus = "awaiting_payment" | "paid" | "shipped" | "received" | "cancelled";
export type PaymentMethod = "instapay" | "cash_on_delivery";

export type ApiOrder = {
  _id: string;
  ad: string;
  listingTitle: string;
  buyer: string;
  seller: string | null;
  kind: "fixed" | "auction";
  amount: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  shipping: {
    name: string;
    phone: string;
    city: string;
    address: string;
    note?: string;
  };
  timeline: { status: OrderStatus; at: string; by?: string }[];
  rating?: { score: number; comment?: string; at?: string };
  createdAt: string;
  updatedAt: string;
};

export type CreateOrderBody = {
  adId: string;
  paymentMethod: PaymentMethod;
  shipping: {
    name: string;
    phone: string;
    city: string;
    address: string;
    note?: string;
  };
};

type ItemResponse = { success: boolean; data: ApiOrder; message?: string };
type ListResponse = { success: boolean; count: number; data: ApiOrder[]; message?: string };

export async function createOrder(token: string, body: CreateOrderBody): Promise<ApiOrder> {
  const response = await fetch(`${API_BASE}/orders`, {
    method: "POST",
    headers: { "content-type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(body),
  });
  const payload = await parseJson<ItemResponse>(response);
  return payload.data;
}

export async function fetchOrders(
  token: string,
  scope: "mine" | "selling" | "all",
): Promise<ApiOrder[]> {
  const response = await fetch(`${API_BASE}/orders/${scope === "all" ? "" : scope}`, {
    headers: authHeaders(token),
  });
  const payload = await parseJson<ListResponse>(response);
  return payload.data ?? [];
}

export async function fetchOrder(token: string, id: string): Promise<ApiOrder> {
  const response = await fetch(`${API_BASE}/orders/${id}`, { headers: authHeaders(token) });
  const payload = await parseJson<ItemResponse>(response);
  return payload.data;
}

export async function rateOrder(
  token: string,
  id: string,
  rating: { score: number; comment?: string },
): Promise<ApiOrder> {
  const response = await fetch(`${API_BASE}/orders/${id}/rating`, {
    method: "POST",
    headers: { "content-type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(rating),
  });
  const payload = await parseJson<ItemResponse>(response);
  return payload.data;
}

export async function setOrderStatus(
  token: string,
  id: string,
  status: OrderStatus,
): Promise<ApiOrder> {
  const response = await fetch(`${API_BASE}/orders/${id}/status`, {
    method: "PATCH",
    headers: { "content-type": "application/json", ...authHeaders(token) },
    body: JSON.stringify({ status }),
  });
  const payload = await parseJson<ItemResponse>(response);
  return payload.data;
}
