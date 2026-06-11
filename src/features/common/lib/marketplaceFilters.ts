export type MarketplaceView = "products" | "requests";

export interface MarketplaceFilters {
  view: MarketplaceView;
  category: string;
  query: string;
}

export const defaultMarketplaceFilters: MarketplaceFilters = {
  view: "products",
  category: "All Categories",
  query: "",
};

export function matchesCategory(itemCategory: string, filterCategory: string) {
  if (filterCategory === "All Categories") return true;

  const item = itemCategory.toLowerCase();
  const filter = filterCategory.toLowerCase();

  return item === filter || item.startsWith(filter) || item.includes(filter);
}

export function matchesQuery(searchableText: string, query: string) {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return true;
  return searchableText.toLowerCase().includes(normalizedQuery);
}
