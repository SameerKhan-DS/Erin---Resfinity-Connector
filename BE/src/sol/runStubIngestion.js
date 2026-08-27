// Phase 1 deliverable: run this to prove the ingestion pipeline mechanics
// work end to end against static fixture data, before Phase 2 wires in a
// real ERIN fetch. `npm run sol:ingest-stub` from BE/.
import "dotenv/config";
import { prisma } from "./db.js";
import "./subscribers/auditSubscriber.js"; // side effect: registers audit listeners
import { runIngestion } from "./ingestionPipeline.js";
import { erinStubDocuments } from "./fixtures/erinStubDocuments.js";
import { seedKnownConnectors } from "./seedConnectors.js";

async function main() {
  await seedKnownConnectors();

  const run = await runIngestion({
    connectorType: "erin",
    operation: "search:stub",
    records: erinStubDocuments,
    requestParams: { source: "fixture" },
  });

  console.log("Ingestion run finished:", run);

  const [propertyCount, pricingCount, taxonomyLinkCount, auditRows] = await Promise.all([
    prisma.property.count(),
    prisma.pricing.count(),
    prisma.propertyTaxonomy.count(),
    prisma.auditLog.findMany({ where: { correlationId: run.correlationId }, orderBy: { createdAt: "asc" } }),
  ]);

  console.log({ propertyCount, pricingCount, taxonomyLinkCount, auditRowCount: auditRows.length });
  console.log("Audit trail for this run:");
  for (const row of auditRows) {
    console.log(`  [${row.stage}] ${row.status} — ${row.message ?? JSON.stringify(row.metadata)}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
