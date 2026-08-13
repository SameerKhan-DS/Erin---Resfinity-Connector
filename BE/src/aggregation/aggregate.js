/**
 * Aggregation & Dedup Layer: merges each connector's canonical output into one
 * hotel list, deduping by Hotel + Room Type + Board (per the architecture diagram),
 * combining the competing supplier offers for each room, and picking the cheapest
 * offer as the room's headline price/availability. Hotels are then sorted by
 * their cheapest room (best price first).
 *
 * @param {{ connectorId: string, canonical: object }[]} connectorResults
 * @param {{ sortBy?: string, board?: string }} filters
 */
// Fields every canonical hotel is guaranteed to have (see transform/canonicalSchema.js)
// and that aggregation itself computes/owns — everything else on a connector's
// hotel object (e.g. TTS's location/image/bedrooms/amenities) is a connector-
// specific extra that should still reach the frontend, just not merged/deduped.
const KNOWN_HOTEL_FIELDS = new Set(["id", "name", "categories", "rooms"]);

export function aggregate(connectorResults, filters = {}) {
  const hotelsById = new Map();

  for (const { canonical } of connectorResults) {
    for (const hotel of canonical.hotels) {
      if (!hotelsById.has(hotel.id)) {
        hotelsById.set(hotel.id, {
          id: hotel.id,
          name: hotel.name,
          categories: hotel.categories,
          roomsByKey: new Map(),
          extra: {},
        });
      }
      const target = hotelsById.get(hotel.id);

      // First connector to report a given extra field wins — avoids one
      // connector's absence of a field (e.g. Erin has no `location`) blanking
      // out another connector's value for the same hotel id.
      for (const [key, value] of Object.entries(hotel)) {
        if (!KNOWN_HOTEL_FIELDS.has(key) && target.extra[key] === undefined) {
          target.extra[key] = value;
        }
      }

      for (const room of hotel.rooms) {
        const key = `${room.roomType}::${room.board}`;
        if (!target.roomsByKey.has(key)) {
          target.roomsByKey.set(key, {
            roomType: room.roomType,
            board: room.board,
            currency: room.currency,
            offers: [],
          });
        }
        const bucket = target.roomsByKey.get(key);
        for (const supplier of room.suppliers) {
          bucket.offers.push({ name: supplier.name, price: supplier.price, availability: room.availability });
        }
      }
    }
  }

  const hotels = Array.from(hotelsById.values())
    .map((hotel) => {
      const rooms = Array.from(hotel.roomsByKey.values()).map((bucket) => {
        const offers = [...bucket.offers].sort((a, b) => a.price - b.price);
        const best = offers[0];
        return {
          roomType: bucket.roomType,
          board: bucket.board,
          currency: bucket.currency,
          price: best.price,
          availability: best.availability,
          suppliers: offers.map(({ name, price }) => ({ name, price })),
        };
      });
      const bestRoom = [...rooms].sort((a, b) => a.price - b.price)[0];
      return {
        ...hotel.extra,
        id: hotel.id,
        name: hotel.name,
        categories: hotel.categories,
        bestPrice: bestRoom.price,
        currency: bestRoom.currency,
        availability: bestRoom.availability,
        suppliers: bestRoom.suppliers,
        rooms,
      };
    })
    .sort((a, b) => a.bestPrice - b.bestPrice);

  return {
    totalHotels: hotels.length,
    filters: { sortBy: filters.sortBy ?? "price", board: filters.board ?? null },
    hotels,
  };
}
