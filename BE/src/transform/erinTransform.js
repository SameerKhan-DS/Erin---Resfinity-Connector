import { canonicalHotelId, canonicalHotelCategories } from "./canonicalSchema.js";

const SUPPLIER_NAME = "ERIN";

/**
 * Erin's raw shape is flat: one row per hotel/room combo.
 * { checkInDate, checkOutDate, guests, hotels: [{ hotelCode, name, roomType, board, currency, netPrice, availability }] }
 */
export function erinTransform(raw) {
  const hotelsById = new Map();

  for (const row of raw.hotels) {
    const id = canonicalHotelId(row.name);
    if (!hotelsById.has(id)) {
      hotelsById.set(id, {
        id,
        name: row.name,
        categories: canonicalHotelCategories(row.name),
        rooms: [],
      });
    }
    hotelsById.get(id).rooms.push({
      roomType: row.roomType,
      board: row.board,
      currency: row.currency,
      price: row.netPrice,
      availability: row.availability,
      suppliers: [{ name: SUPPLIER_NAME, price: row.netPrice }],
    });
  }

  return {
    checkIn: raw.checkInDate,
    checkOut: raw.checkOutDate,
    guests: raw.guests,
    hotels: Array.from(hotelsById.values()),
  };
}
