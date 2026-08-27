// Phase 2 deliverable: real ERIN data through the same pipeline Phase 1
// proved with fixtures. Phase 3 extracted the per-operation wiring this
// script used to inline into erinOperations.js (shared with the admin HTTP
// route) — this script is now just that dispatcher plus the convenience of
// picking a real target property from the search results automatically.
// `npm run sol:ingest-erin` from BE/.
import "dotenv/config";
import { prisma } from "./db.js";
import "./subscribers/auditSubscriber.js";
import { runErinOperation } from "./erinOperations.js";
import { seedKnownConnectors } from "./seedConnectors.js";

const SEARCH_PARAMS = { checkIn: "2026-09-15", checkOut: "2026-09-22", guests: 2 };

async function main() {
  await seedKnownConnectors();

  console.log("Fetching real ERIN search results for", SEARCH_PARAMS);
  const { run: searchRun, records: documents } = await runErinOperation({
    operation: "search",
    params: SEARCH_PARAMS,
  });
  console.log(`Got ${documents.length} real documents from ERIN`);
  console.log(
    `Search ingestion: ${searchRun.status} — ${searchRun.recordsUpserted}/${searchRun.recordsFetched} upserted, ${searchRun.recordsFailed} failed`
  );

  if (documents.length === 0) {
    console.log("No documents returned for these search params — nothing to enrich. Try different dates.");
    return;
  }

  const target = documents[0];
  const stockItemId = target.stockItemId;
  const duration = target.duration ?? 7;
  // Search used a +/-10 day tolerance (see erin.js), so the literal
  // SEARCH_PARAMS.checkIn isn't necessarily a real priced date for this
  // specific property — the document's own price entry carries the actual
  // date ERIN has real inventory for.
  const targetDate =
    target.accommodationOnlyPrices?.[0]?.targetDate ?? target.packagePrices?.[0]?.targetDate ?? SEARCH_PARAMS.checkIn;
  console.log(
    `Enriching stockItemId ${stockItemId} (${target.accommodationName ?? "unnamed"}) for ${targetDate} with detail pricing + blackout dates...`
  );

  const { run: detailRun } = await runErinOperation({
    operation: "detail_pricing",
    params: { stockItemId, checkIn: targetDate, duration, adults: SEARCH_PARAMS.guests },
  });
  console.log("Detail pricing ingestion:", detailRun.status);

  const { run: blackoutRun } = await runErinOperation({
    operation: "blackout_dates",
    params: { stockItemId },
  });
  console.log("Blackout dates ingestion:", blackoutRun.status);

  const [propertyCount, pricingCount, availabilityCount] = await Promise.all([
    prisma.property.count(),
    prisma.pricing.count(),
    prisma.availability.count(),
  ]);
  console.log({ propertyCount, pricingCount, availabilityCount });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
