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
export function aggregate(connectorResults, filters = {}) {
  const hotelsById = new Map();

  for (const { canonical } of connectorResults) {
    for (const hotel of canonical.hotels) {
      if (!hotelsById.has(hotel.id)) {
        hotelsById.set(hotel.id, {
          id: hotel.id,
          name: hotel.name,
          categories: hotel.categories,
          details: hotel.details,
          roomsByKey: new Map(),
        });
      }
      const target = hotelsById.get(hotel.id);
      // Prefer whichever connector's canonical hotel actually carries the rich
      // `details` extension (only Erin sets it today).
      target.details ??= hotel.details;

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
        id: hotel.id,
        name: hotel.name,
        categories: hotel.categories,
        details: hotel.details,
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
