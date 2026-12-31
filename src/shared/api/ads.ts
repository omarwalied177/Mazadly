import { API_BASE, authHeaders, parseJson } from "./client";

export type ApiAd = {
  _id: string;
  title: string;
  category: string;
  description: string;
  condition: string;
  images: string[];
  listingType: "fixed" | "auction";
  fixedPrice?: number;
  startingBid?: number;
  bidIncrement?: number;
  currentBid?: number;
  bidsCount?: number;
  auctionEndDate?: string;
  sellerName?: string;
  sellerRating?: number;
  status: string;
  createdAt: string;
  demo?: boolean;
  sellerId?: string | null;
  ended?: boolean;
  winner?: { name: string; amount: number } | null;
  /** Set by the API for this caller: an ended auction they won. */
  youWon?: boolean;
  /** Set by the API for this caller: a fixed listing they may buy. */
  canBuy?: boolean;
};

export type ApiBidResponse = {
  success: boolean;
  data?: {
    bid: { amount: number; bidderName: string };
    ad: ApiAd;
  };
  message?: string;
};

type ApiListResponse<T> = {
  success: boolean;
  count: number;
  total?: number;
  page?: number;
  pages?: number;
  data: T[];
  message?: string;
};

type ApiItemResponse<T> = {
  success: boolean;
  data: T;
  message?: string;
};

export type ListingSort = "ending" | "newest" | "price-asc" | "price-desc";
export type ListingType = "all" | "auction" | "fixed";

export type ListingQuery = {
  type?: ListingType;
  category?: string;
  q?: string;
  sort?: ListingSort;
  page?: number;
  limit?: number;
};

export type ListingPage = {
  items: ApiAd[];
  total: number;
  page: number;
  pages: number;
};

function buildQuery(query: ListingQuery) {
  const params = new URLSearchParams();
  if (query.type && query.type !== "all") params.set("listingType", query.type);
  if (query.category) params.set("category", query.category);
  if (query.q?.trim()) params.set("q", query.q.trim());
  if (query.sort) params.set("sort", query.sort);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  return params.toString();
}

export async function fetchListings(query: ListingQuery = {}): Promise<ListingPage> {
  const qs = buildQuery(query);
  const response = await fetch(`${API_BASE}/ads${qs ? `?${qs}` : ""}`);
  const payload = await parseJson<ApiListResponse<ApiAd>>(response);
  return {
    items: payload.data ?? [],
    total: payload.total ?? payload.data?.length ?? 0,
    page: payload.page ?? 1,
    pages: payload.pages ?? 1,
  };
}

export async function fetchAdById(id: string, token?: string | null) {
  // The token is optional: the listing is public. When it is sent, the API can
  // say whether this caller may buy it or has won it, instead of the browser
  // re-deriving that rule.
  const response = await fetch(`${API_BASE}/ads/${id}`, { headers: authHeaders(token) });
  const payload = await parseJson<ApiItemResponse<ApiAd>>(response);
  return payload.data;
}

export async function createAd(payload: Record<string, unknown>, token: string) {
  const response = await fetch(`${API_BASE}/ads`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJson<ApiItemResponse<ApiAd>>(response);
}

export async function placeBid(adId: string, amount: number, token: string, bidderName?: string) {
  const response = await fetch(`${API_BASE}/ads/${adId}/bids`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ amount, bidderName }),
  });
  return parseJson<ApiBidResponse>(response);
}

export function getPrice(ad: ApiAd) {
  if (ad.listingType === "fixed") return ad.fixedPrice ?? 0;
  return ad.currentBid ?? ad.startingBid ?? 0;
}

export function getMinimumBid(ad: ApiAd) {
  const increment = ad.bidIncrement || 1;
  return (ad.currentBid ?? ad.startingBid ?? 0) + increment;
}

export function getAdImage(ad: ApiAd) {
  return ad.images?.[0] || "";
}

export function isEnded(ad: ApiAd) {
  if (ad.listingType !== "auction") return false;
  if (!ad.auctionEndDate) return true;
  return new Date(ad.auctionEndDate).getTime() <= Date.now();
}
