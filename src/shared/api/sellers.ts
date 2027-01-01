import { API_BASE, parseJson } from "./client";
import type { ApiAd } from "./ads";

export type ApiSeller = {
  _id: string;
  name: string;
  memberSince: string;
  activeListings: number;
  completedSales: number;
  rating: { average: number | null; count: number };
  listings: ApiAd[];
};

type ItemResponse = { success: boolean; data: ApiSeller; message?: string };

export async function fetchSeller(id: string): Promise<ApiSeller> {
  const response = await fetch(`${API_BASE}/sellers/${id}`);
  const payload = await parseJson<ItemResponse>(response);
  return payload.data;
}
