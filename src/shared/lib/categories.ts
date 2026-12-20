// The category list is shared with the seed data on the server, so a filter
// always matches the value stored on a listing.
export const CATEGORIES = [
  "Electronics",
  "Fashion & Apparel",
  "Collectibles",
  "Art & Antiques",
  "Jewelry & Watches",
  "Home & Furniture",
  "Sports & Outdoors",
  "Vehicles",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const ALL_CATEGORIES = "All categories";
