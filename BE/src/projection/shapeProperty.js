// Prisma's raw query result isn't what a consumer should see directly —
// Decimal fields need converting to plain numbers, dates to plain
// "YYYY-MM-DD" strings, and the Location self-relation (a parent chain of
// rows) flattens into named {country, region, resort} fields, matching the
// convention erinTransform.js already established for this same data.

function toNumber(value) {
  return value == null ? null : Number(value);
}

function toDateString(value) {
  return value == null ? null : value.toISOString().slice(0, 10);
}

function flattenLocationChain(location) {
  const chain = { country: null, region: null, resort: null };
  let node = location;
  while (node) {
    if (node.level === "COUNTRY") chain.country = node.name;
    else if (node.level === "REGION") chain.region = node.name;
    else if (node.level === "RESORT") chain.resort = node.name;
    node = node.parent ?? null;
  }
  return chain;
}

export function shapeProperty(property) {
  return {
    id: property.id,
    status: property.status,
    name: property.name,
    description: property.description,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    maxOccupancy: property.maxOccupancy,
    images: property.images ?? [],
    distances: {
      beachM: property.distanceBeachM,
      airportM: property.distanceAirportM,
      restaurantM: property.distanceRestaurantM,
      shopM: property.distanceShopM,
    },
    location: flattenLocationChain(property.location),
    propertyType: property.propertyType
      ? {
          category: property.propertyType.category,
          subType: property.propertyType.subType,
          tier: property.propertyType.tier,
        }
      : null,
    amenities: property.taxonomies.map((pt) => pt.taxonomy.name),
    pricing: property.pricing.map((p) => ({
      date: toDateString(p.date),
      duration: p.duration,
      isPackage: p.isPackage,
      currency: p.currency,
      basePrice: toNumber(p.basePrice),
      discount: toNumber(p.discount),
      supplement: toNumber(p.supplement),
      totalPrice: toNumber(p.totalPrice),
    })),
    availability: property.availability.map((a) => ({
      date: toDateString(a.date),
      duration: a.duration,
      isAvailable: a.isAvailable,
    })),
  };
}
