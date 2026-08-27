const SUPPLIER_NAME = "ERIN";

// Curated subset of Erin's ~150 boolean `has*`/flag fields, in display priority
// order. Keeping this to what's actually useful in a property listing rather
// than dumping the full flag set.
export const AMENITY_FLAGS = [
  ["hasPrivatePool", "Private Pool"],
  ["hasHeatedPool", "Heated Pool"],
  ["hasInfinityPool", "Infinity Pool"],
  ["hasPool", "Pool"],
  ["hasSeaView", "Sea View"],
  ["hasMountainView", "Mountain View"],
  ["hasGardenView", "Garden View"],
  ["hasWifi", "WiFi"],
  ["hasAirConditioning", "Air Conditioning"],
  ["hasHotTub", "Hot Tub"],
  ["hasJacuzzi", "Jacuzzi"],
  ["hasSauna", "Sauna"],
  ["hasBBQ", "BBQ"],
  ["hasEnclosedGarden", "Enclosed Garden"],
  ["hasGarden", "Garden"],
  ["hasBalcony", "Balcony"],
  ["hasDishWasher", "Dishwasher"],
  ["hasGamesRoom", "Games Room"],
  ["hasCinemaRoom", "Cinema Room"],
  ["hasGymEquipment", "Gym"],
  ["hasTennisCourt", "Tennis Court"],
  ["hasDisabledAccess", "Accessible"],
  ["allowsPets", "Pet Friendly"],
];

export function stripHtml(html) {
  if (!html) return "";
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&rsquo;|&lsquo;/g, "'")
    .replace(/&ndash;/g, "-")
    .replace(/&mdash;/g, "—")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function metersToLabel(meters) {
  if (meters == null) return null;
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${meters} m`;
}

// Erin's search API rejects every geographic-area filter field we've tried
// (see erin.js) with a bare 400, so location filtering happens here instead:
// fetch unfiltered (all destinations), then keep only documents whose
// country/region/resort matches what was selected. Each villa document
// already carries this in countryName/countryRegionName/resortName, so this
// costs nothing extra to fetch.
function matchesLocation(doc, location) {
  if (!location) return true;
  const needle = location.trim().toLowerCase();
  return [doc.countryRegionName, doc.resortName, doc.countryName].some(
    (value) => value && value.trim().toLowerCase() === needle
  );
}

function buildDetails(doc) {
  return {
    location: {
      resort: doc.resortName ?? null,
      region: doc.countryRegionName ?? null,
      country: doc.countryName ?? null,
    },
    description: stripHtml(doc.description),
    images: (doc.images ?? []).map((img) => img.url).filter(Boolean),
    bedrooms: doc.numberOfBedrooms ?? null,
    bathrooms: doc.numberOfBathrooms ?? null,
    pools: doc.numberOfPools ?? null,
    maxOccupancy: doc.maxOccupancy ?? null,
    distances: {
      beach: metersToLabel(doc.distanceFromBeach),
      airport: metersToLabel(doc.distanceFromAirport),
      restaurant: metersToLabel(doc.distanceFromRestaurant),
      shop: metersToLabel(doc.distanceFromShop),
    },
    amenities: AMENITY_FLAGS.filter(([key]) => doc[key] === true).map(([, label]) => label),
  };
}

/**
 * SABT's VillaCard picks the price record matching the search's check-in
 * date, falling back to the first available record when there's no exact
 * match (SABT frontend: FrameVilla.jsx). Price is in pence, same as SABT
 * divides by 100 before display.
 */
export function pickVillaPrice(doc, checkIn) {
  const isVillaOnly = doc.packagePrices == null;
  const records = isVillaOnly ? doc.accommodationOnlyPrices : doc.packagePrices;
  const record = records?.find((r) => r.targetDate === checkIn) ?? records?.[0];
  if (!record) return null;
  return { isVillaOnly, price: record.price / 100 };
}

/**
 * Erin's real search returns individual bookable villas under
 * contentDocumentsAndAggregations.documents, not hotel room-type rows.
 * Each villa becomes one canonical "hotel" with a single room representing
 * the whole-villa stay (villas don't have hotel-style room-type/board
 * inventory, and search results don't expose a stock count, so a returned
 * villa is treated as available).
 *
 * `details` is an Erin-only optional extension of the canonical shape (rich
 * listing content: images, description, amenities, distances, location) —
 * Resfinity's mock connector doesn't set it, so consumers must treat it as
 * possibly absent.
 */
export function erinTransform(raw, params = {}) {
  const documents = raw?.contentDocumentsAndAggregations?.documents ?? [];

  const hotels = documents
    .filter((doc) => matchesLocation(doc, params.location))
    .map((doc) => {
      const priced = pickVillaPrice(doc, params.checkIn);
      if (!priced) return null;

      return {
        id: `erin-${doc.stockItemId}`,
        name: doc.accommodationName,
        categories: [],
        details: buildDetails(doc),
        rooms: [
          {
            roomType: "Whole Villa",
            board: priced.isVillaOnly ? "Self-Catering" : "Package",
            currency: params.currency ?? "GBP",
            price: priced.price,
            availability: 1,
            suppliers: [{ name: SUPPLIER_NAME, price: priced.price }],
          },
        ],
      };
    })
    .filter(Boolean);

  return {
    checkIn: params.checkIn,
    checkOut: params.checkOut,
    guests: params.guests,
    hotels,
  };
}
