// Audit logging is a pure subscriber — it never gets called directly by
// whatever emits these events (the ingestion pipeline, and now the
// projection pipeline too — `run:started`/`run:finished` are generic,
// not ingestion-specific, per IngestionRun's own schema comment: "One row
// per ingestion or projection pass"). Importing this module (for its side
// effect of registering these listeners) is what "turns on" auditing; a
// pipeline works identically without it, just silently.
import { bus } from "../eventBus.js";
import { prisma } from "../db.js";

bus.on("run:started", async ({ correlationId, ingestionRunId, operation, stage, source, recordsFetched }) => {
  await prisma.auditLog.create({
    data: {
      correlationId,
      ingestionRunId,
      stage,
      source,
      status: "received",
      message: `operation=${operation}`,
      metadata: { recordsFetched },
    },
  });
});

bus.on("PropertyIngested", async ({ correlationId, ingestionRunId, propertyId, stockItemId }) => {
  await prisma.auditLog.create({
    data: {
      correlationId,
      ingestionRunId,
      stage: "persist",
      source: "sol-core",
      status: "success",
      metadata: { propertyId, stockItemId },
    },
  });
});

bus.on("record:failed", async ({ correlationId, ingestionRunId, error }) => {
  await prisma.auditLog.create({
    data: {
      correlationId,
      ingestionRunId,
      stage: "canonicalize",
      source: "sol-core",
      status: "error",
      message: error,
    },
  });
});

bus.on("run:finished", async ({ correlationId, ingestionRunId, status, stage, source, recordsFetched, recordsUpserted, recordsFailed }) => {
  await prisma.auditLog.create({
    data: {
      correlationId,
      ingestionRunId,
      stage,
      source,
      status: status === "SUCCESS" ? "success" : "error",
      // "upserted" reads correctly for an ingestion run; "processed" is the
      // neutral word that's also accurate for a projection (read) run —
      // this message template is shared by both via the same event.
      message: `${status}: ${recordsUpserted}/${recordsFetched} processed, ${recordsFailed} failed`,
      metadata: { recordsFetched, recordsUpserted, recordsFailed },
    },
  });
});
