const SUPPLIER_NAME = "TTS";

// TTS returns prices in minor currency units (pence for GBP) — confirmed
// against a live response where a week's accommodation-only price came back
// as 115095 for a modest 2-bed/2-bath villa; at face value (£115,095/week)
// that's implausible, but divided by 100 (£1,150.95/week) it matches real
// market rates for the property.
const MINOR_UNITS_DIVISOR = 100;

function buildLocation(doc) {
  return [doc.resortName, doc.countryAreaName, doc.countryName].filter(Boolean).join(", ") || null;
}

// Each entry is either a single [flag, label] pair or a group of them tried
// in priority order where only the first true flag counts — e.g. a villa
// with both hasPrivatePool and hasPool (a broader, often-inaccurate flag on
// the same record) should only ever show "Private Pool", not both.
const AMENITY_GROUPS = [
  [["hasPrivatePool", "Private Pool"], ["hasSharedPool", "Shared Pool"], ["hasPool", "Pool"]],
  [["hasHotTub", "Hot Tub"], ["hasJacuzzi", "Jacuzzi"]],
  [["hasSeaView", "Sea View"], ["hasMountainView", "Mountain View"], ["hasLakeView", "Lake View"]],
  [["hasAirConditioning", "Air Conditioning"]],
  [["hasWifi", "WiFi"]],
  [["hasBBQ", "BBQ"]],
  [["hasTennisCourt", "Tennis Court"]],
  [["hasGymEquipment", "Gym"]],
  [["hasDisabledAccess", "Disabled Access"]],
];

function buildAmenities(doc) {
  const amenities = AMENITY_GROUPS.map((group) => group.find(([flag]) => doc[flag] === true)?.[1]).filter(Boolean);
  if (doc.allowsPets === true) amenities.push("Pet Friendly");
  return amenities;
}

const HTML_ENTITIES = {
  "&rsquo;": "’",
  "&lsquo;": "‘",
  "&rdquo;": "”",
  "&ldquo;": "“",
  "&nbsp;": " ",
  "&amp;": "&",
  "&quot;": '"',
  "&#39;": "'",
};

function stripHtml(html) {
  if (typeof html !== "string") return null;
  const withoutTags = html.replace(/<[^>]*>/g, " ");
  const withEntitiesDecoded = withoutTags.replace(/&[a-z#0-9]+;/gi, (entity) => HTML_ENTITIES[entity] ?? entity);
  return withEntitiesDecoded.replace(/\s+/g, " ").trim() || null;
}

/**
 * TTS's raw shape (villa search): { currencyCode, contentDocumentsAndAggregations: { documents: [...] } }.
 * Despite the reference project's frontend sourcing name/image/location from a
 * separate Elasticsearch join, the TTS document itself does carry usable
 * accommodationName/resortName/countryName/images fields — using them here
 * stays within the TTS-only scope decision (no external system added) while
 * giving a much more realistic villa card than a synthesized placeholder.
 */
export function ttsTransform(raw, params) {
  const documents = raw?.contentDocumentsAndAggregations?.documents || [];
  const currency = raw?.currencyCode || process.env.TTS_DEFAULT_CURRENCY || "GBP";

  const hotels = documents
    .map((doc) => {
      const rooms = [];
      const packagePrice = doc?.packagePrices?.[0]?.price;
      const accomPrice = doc?.accommodationOnlyPrices?.[0]?.price;

      if (typeof packagePrice === "number" && packagePrice > 0) {
        rooms.push({
          roomType: "Whole Villa",
          board: "Package (Flights Incl.)",
          currency,
          price: packagePrice / MINOR_UNITS_DIVISOR,
          availability: 1,
          suppliers: [{ name: SUPPLIER_NAME, price: packagePrice / MINOR_UNITS_DIVISOR }],
        });
      }
      if (typeof accomPrice === "number" && accomPrice > 0) {
        rooms.push({
          roomType: "Whole Villa",
          board: "Accommodation Only",
          currency,
          price: accomPrice / MINOR_UNITS_DIVISOR,
          availability: 1,
          suppliers: [{ name: SUPPLIER_NAME, price: accomPrice / MINOR_UNITS_DIVISOR }],
        });
      }

      // A villa with no valid price is dropped rather than returned with an
      // empty rooms[] — aggregate.js/PropertyCard assume every hotel has a
      // headline price.
      if (rooms.length === 0) return null;

      return {
        id: String(doc.stockItemId),
        name: doc.accommodationName || `Villa ${doc.stockItemId}`,
        categories: [],
        rooms,
        location: buildLocation(doc),
        image: doc.images?.[0]?.url ?? null,
        photoCount: doc.images?.length ?? 0,
        description: stripHtml(doc.description),
        bedrooms: doc.numberOfBedrooms ?? null,
        bathrooms: doc.numberOfBathrooms ?? null,
        maxOccupancy: doc.maxOccupancy ?? null,
        pools: doc.numberOfPools ?? null,
        distanceFromBeach: doc.distanceFromBeach ?? null,
        distanceFromAirport: doc.distanceFromAirport ?? null,
        amenities: buildAmenities(doc),
        allowsPets: doc.allowsPets ?? null,
      };
    })
    .filter(Boolean);

  return {
    checkIn: params.checkIn,
    checkOut: params.checkOut,
    guests: Number(params.guests) || 1,
    hotels,
  };
}
