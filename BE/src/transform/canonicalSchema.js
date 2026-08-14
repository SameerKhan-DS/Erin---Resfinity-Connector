/**
 * Canonical hotel/room shape every connector's transform() must produce:
 *
 * {
 *   checkIn: "YYYY-MM-DD", checkOut: "YYYY-MM-DD", guests: number,
 *   hotels: [{
 *     id: string,            // stable across suppliers so aggregation can merge on it
 *     name: string,
 *     categories: number[],  // star rating
 *     rooms: [{
 *       roomType: string, board: string, currency: string,
 *       price: number, availability: number,
 *       suppliers: [{ name: string, price: number }]  // this connector's own offer
 *     }]
 *   }]
 * }
 *
 * Dummy dataset is small and known ahead of time, so hotel identity/rating are
 * looked up by name here rather than invented per-connector — this is what lets
 * Erin's "Hotel Sunshine" and Resfinity's "Hotel Sunshine" merge into one hotel
 * during aggregation instead of showing up as two unrelated entries.
 */
export const HOTEL_ID_BY_NAME = {
  "Hotel Sunshine": "H1001",
  "Ocean Breeze Resort": "H1002",
  "Palm Garden Inn": "H1003",
  "Sunset Bay Hotel": "H1004",
};

export const HOTEL_CATEGORY_BY_NAME = {
  "Hotel Sunshine": [4],
  "Ocean Breeze Resort": [5],
  "Palm Garden Inn": [3],
  "Sunset Bay Hotel": [4],
};

export function canonicalHotelId(name) {
  return HOTEL_ID_BY_NAME[name] ?? name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function canonicalHotelCategories(name) {
  return HOTEL_CATEGORY_BY_NAME[name] ?? [3];
}
