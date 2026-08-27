import { AMENITY_FLAGS, stripHtml } from "../transform/erinTransform.js";

/**
 * Maps one raw ERIN "documents[]" entry (the aggregated-content-search shape
 * erin.js already fetches — villa_response_format.md §2c) into the
 * intermediate canonical shape the rule pipeline + persistence layer expect.
 *
 * Two things this endpoint does NOT carry, left null/empty on purpose rather
 * than faked: PropertyType (category/style live in ERIN's separate ES
 * `_source` search, not this endpoint) and a region-group location level
 * (only country/region/resort are present here). Both are real gaps to
 * revisit if/when an ES-based enrichment call is added — not something to
 * paper over now.
 */
export function canonicalize(doc) {
  if (doc.stockItemId == null) {
    throw new Error("missing stockItemId — cannot trace/join this record, dropping it");
  }

  const amenities = AMENITY_FLAGS.filter(([key]) => doc[key] === true).map(([, label]) => label);

  const pricing = [
    ...(doc.accommodationOnlyPrices ?? []).map((p) => ({ ...p, isPackage: false, duration: doc.duration })),
    ...(doc.packagePrices ?? []).map((p) => ({ ...p, isPackage: true, duration: doc.duration })),
  ];

  return {
    externalId: String(doc.stockItemId),
    name: doc.accommodationName,
    description: stripHtml(doc.description),
    bedrooms: doc.numberOfBedrooms ?? null,
    bathrooms: doc.numberOfBathrooms ?? null,
    maxOccupancy: doc.maxOccupancy ?? null,
    distanceBeachM: doc.distanceFromBeach ?? null,
    distanceAirportM: doc.distanceFromAirport ?? null,
    distanceRestaurantM: doc.distanceFromRestaurant ?? null,
    distanceShopM: doc.distanceFromShop ?? null,
    images: (doc.images ?? []).map((img) => img.url).filter(Boolean),
    location: {
      country: doc.countryName ?? null,
      region: doc.countryRegionName ?? null,
      resort: doc.resortName ?? null,
    },
    amenities,
    pricing,
  };
}
