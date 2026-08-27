// Idempotent upserts for one canonicalized+rule-processed record. Re-running
// ingestion for the same source records updates existing rows rather than
// duplicating them — Property/Pricing/Taxonomy links all resolve through
// their real unique constraints (ExternalIdentifier.supplierId+key+value,
// Pricing.propertyId+date+duration+isPackage, Taxonomy.kind+name), not by
// assuming call order.

async function findOrCreateLocation(tx, { level, name, parentId }) {
  if (!name) return null;
  const existing = await tx.location.findFirst({ where: { level, name, parentId: parentId ?? null } });
  if (existing) return existing;
  return tx.location.create({ data: { level, name, parentId: parentId ?? null } });
}

async function resolveLocationChain(tx, { country, region, resort }) {
  const countryLoc = country ? await findOrCreateLocation(tx, { level: "COUNTRY", name: country, parentId: null }) : null;
  const regionLoc = region
    ? await findOrCreateLocation(tx, { level: "REGION", name: region, parentId: countryLoc?.id ?? null })
    : null;
  const resortLoc = resort
    ? await findOrCreateLocation(tx, { level: "RESORT", name: resort, parentId: regionLoc?.id ?? null })
    : null;
  return resortLoc ?? regionLoc ?? countryLoc ?? null;
}

async function findPropertyIdByExternalId(prisma, { connectorId, externalId }) {
  const extId = await prisma.externalIdentifier.findUnique({
    where: {
      supplierId_key_value: { supplierId: connectorId, key: "stockItemId", value: externalId },
    },
  });
  if (!extId) {
    throw new Error(
      `no Property found for stockItemId ${externalId} — run a search ingestion for it before enrichment`
    );
  }
  return extId.entityId;
}

/**
 * @param {object} params
 * @param {object} params.raw - the original, untransformed source record (stored for traceability)
 * @param {object} params.canonical - output of canonicalize.js + the rule pipeline
 * @param {string} params.connectorId - ConnectorConfig.id of the source supplier
 * @returns {Promise<string>} the Property id
 */
export async function persistCanonicalProperty({ prisma, raw, canonical, connectorId }) {
  return prisma.$transaction(async (tx) => {
    const location = await resolveLocationChain(tx, canonical.location);

    const propertyData = {
      supplierId: connectorId,
      locationId: location?.id ?? null,
      name: canonical.name,
      description: canonical.description,
      bedrooms: canonical.bedrooms,
      bathrooms: canonical.bathrooms,
      maxOccupancy: canonical.maxOccupancy,
      distanceBeachM: canonical.distanceBeachM,
      distanceAirportM: canonical.distanceAirportM,
      distanceRestaurantM: canonical.distanceRestaurantM,
      distanceShopM: canonical.distanceShopM,
      images: canonical.images,
      rawSnapshot: raw,
    };

    const existingExtId = await tx.externalIdentifier.findUnique({
      where: {
        supplierId_key_value: { supplierId: connectorId, key: "stockItemId", value: canonical.externalId },
      },
    });

    const property = existingExtId
      ? await tx.property.update({ where: { id: existingExtId.entityId }, data: propertyData })
      : await tx.property.create({ data: propertyData });

    if (!existingExtId) {
      await tx.externalIdentifier.create({
        data: {
          entityType: "property",
          entityId: property.id,
          supplierId: connectorId,
          key: "stockItemId",
          value: canonical.externalId,
        },
      });
    }

    for (const name of canonical.amenities) {
      const taxonomy = await tx.taxonomy.upsert({
        where: { kind_name: { kind: "AMENITY", name } },
        create: { kind: "AMENITY", name },
        update: {},
      });
      await tx.propertyTaxonomy.upsert({
        where: { propertyId_taxonomyId: { propertyId: property.id, taxonomyId: taxonomy.id } },
        create: { propertyId: property.id, taxonomyId: taxonomy.id },
        update: {},
      });
    }

    for (const p of canonical.pricing) {
      const date = new Date(`${p.targetDate}T00:00:00Z`);
      const data = {
        currency: "GBP",
        basePrice: p.basePrice,
        discount: p.discount,
        supplement: p.supplement,
        totalPrice: p.totalPrice,
        lineItems: p,
      };
      await tx.pricing.upsert({
        where: {
          propertyId_date_duration_isPackage: {
            propertyId: property.id,
            date,
            duration: p.duration,
            isPackage: p.isPackage,
          },
        },
        create: { propertyId: property.id, date, duration: p.duration, isPackage: p.isPackage, ...data },
        update: data,
      });
    }

    return property.id;
  });
}

/**
 * Persists one detail-pricing (PRICE_BREAKDOWN) result against an already-
 * ingested Property. Shares the same Pricing unique constraint
 * (propertyId+date+duration+isPackage) as search-endpoint pricing, so a
 * detail-pricing call for a date/duration the search already priced
 * overwrites it with the more precise real breakdown — that's intentional,
 * not a collision to avoid.
 *
 * @returns {Promise<string>} the Property id
 */
export async function persistDetailPricing({ prisma, connectorId, canonical }) {
  const propertyId = await findPropertyIdByExternalId(prisma, {
    connectorId,
    externalId: canonical.externalId,
  });

  const date = new Date(`${canonical.date}T00:00:00Z`);
  const data = {
    currency: "GBP",
    basePrice: canonical.basePrice,
    discount: canonical.discount,
    supplement: canonical.supplement,
    totalPrice: canonical.totalPrice,
    occupancyAdults: canonical.occupancy?.adults ?? null,
    occupancyChildren: canonical.occupancy?.children ?? null,
    occupancyInfants: canonical.occupancy?.infants ?? null,
    lineItems: canonical.lineItems,
  };

  await prisma.pricing.upsert({
    where: {
      propertyId_date_duration_isPackage: { propertyId, date, duration: canonical.duration, isPackage: false },
    },
    create: { propertyId, date, duration: canonical.duration, isPackage: false, ...data },
    update: data,
  });

  return propertyId;
}

/**
 * Persists one blackout-dates result against an already-ingested Property.
 * @returns {Promise<string>} the Property id
 */
export async function persistAvailability({ prisma, connectorId, canonical }) {
  const propertyId = await findPropertyIdByExternalId(prisma, {
    connectorId,
    externalId: canonical.externalId,
  });

  for (const { date, duration, isAvailable } of canonical.availability) {
    const d = new Date(`${date}T00:00:00Z`);
    await prisma.availability.upsert({
      where: { propertyId_date_duration: { propertyId, date: d, duration } },
      create: { propertyId, date: d, duration, isAvailable },
      update: { isAvailable, fetchedAt: new Date() },
    });
  }

  return propertyId;
}
