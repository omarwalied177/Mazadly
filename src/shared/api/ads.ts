export type ApiAd = {
  _id: string;
  title: string;
  category: string;
  description: string;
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
  watchers?: number;
  status: string;
  createdAt: string;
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
  data: T[];
  message?: string;
};

type ApiItemResponse<T> = {
  success: boolean;
  data: T;
  message?: string;
};

async function parseJson<T>(response: Response): Promise<T> {
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.message || "Request failed");
  }
  return payload;
}

export async function fetchAuctionAds() {
  const response = await fetch("/api/ads?listingType=auction");
  const payload = await parseJson<ApiListResponse<ApiAd>>(response);
  return payload.data;
}

export async function fetchAdById(id: string) {
  const response = await fetch(`/api/ads/${id}`);
  const payload = await parseJson<ApiItemResponse<ApiAd>>(response);
  return payload.data;
}

// AFTER
export async function createAd(payload: Record<string, unknown>, token: string) {
  const response = await fetch("/api/ads", {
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
  const response = await fetch(`/api/ads/${adId}/bids`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ amount, bidderName }),
  });
  return parseJson<ApiBidResponse>(response);
}

export function getMinimumBid(ad: ApiAd) {
  const increment = ad.bidIncrement || 1;
  return (ad.currentBid ?? ad.startingBid ?? 0) + increment;
}

export function getTimeLeft(endDate?: string) {
  if (!endDate) {
    return { h: 0, m: 0, s: 0 };
  }

  const diffMs = Math.max(new Date(endDate).getTime() - Date.now(), 0);
  const totalSeconds = Math.floor(diffMs / 1000);

  return {
    h: Math.floor(totalSeconds / 3600),
    m: Math.floor((totalSeconds % 3600) / 60),
    s: totalSeconds % 60,
  };
}

export function getAdImage(ad: ApiAd) {
  return ad.images[0] || "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=600";
}
