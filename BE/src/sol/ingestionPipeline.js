import { randomUUID } from "node:crypto";
import { prisma } from "./db.js";
import { emitAndWait } from "./eventBus.js";
import { canonicalize } from "./canonicalize.js";
import { runRules, normalizeMoney, computePriceTotals } from "./rules/index.js";
import { persistCanonicalProperty } from "./persist.js";

const RULES = [normalizeMoney, computePriceTotals];

/**
 * Default per-record handler: full new-Property ingestion from a search-
 * endpoint "documents[]" record (canonicalize -> rule pipeline -> persist).
 * Phase 2's enrichment operations (detail pricing, blackout dates) pass
 * their own `handleRecord`, since those update an already-ingested
 * Property's related rows rather than canonicalizing a new one.
 */
async function handleSearchRecord(raw, { connectorId }) {
  let canonical = canonicalize(raw);
  canonical = runRules(canonical, RULES);
  const propertyId = await persistCanonicalProperty({ prisma, raw, canonical, connectorId });
  return { propertyId, externalId: canonical.externalId };
}

/**
 * SOL Core ingestion pipeline: ingest -> canonicalize -> rule pipeline ->
 * persist -> audit (via emitted events, not direct calls — see eventBus.js).
 * Source-agnostic: `records` is whatever the caller already fetched, and
 * `handleRecord` is whatever turns one raw record into a persisted change —
 * the run/audit/event lifecycle around it is identical either way.
 *
 * @param {object} params
 * @param {string} params.connectorType - e.g. "erin"
 * @param {string} params.operation - e.g. "search:stub", "search", "detail_pricing", "blackout_dates"
 * @param {object[]} params.records - raw source records to ingest
 * @param {object} [params.requestParams] - stored on the IngestionRun for traceability
 * @param {(raw: object, ctx: { connectorId: string }) => Promise<{propertyId: string, externalId: string}>} [params.handleRecord]
 *   - defaults to full new-Property ingestion (search); pass a different one for enrichment operations
 */
export async function runIngestion({
  connectorType,
  operation,
  records,
  requestParams = {},
  handleRecord = handleSearchRecord,
  adminId,
}) {
  const correlationId = randomUUID();

  const connector = await prisma.connectorConfig.findFirst({
    where: { type: connectorType, role: "SOURCE" },
  });
  if (!connector) {
    throw new Error(`No SOURCE connector registered for type "${connectorType}"`);
  }
  // Enforces the admin on/off toggle (Phase 3) — until now this flag existed
  // in the schema but nothing actually checked it, so a disabled connector
  // would still run ingestion.
  if (!connector.enabled) {
    throw new Error(`Connector "${connectorType}" is disabled — enable it before running ingestion`);
  }

  const ingestionRun = await prisma.ingestionRun.create({
    data: {
      correlationId,
      connectorId: connector.id,
      adminId: adminId ?? null,
      operation,
      status: "RUNNING",
      requestParams,
      recordsFetched: records.length,
    },
  });

  await emitAndWait("run:started", {
    correlationId,
    ingestionRunId: ingestionRun.id,
    operation,
    stage: "ingest",
    source: connectorType,
    recordsFetched: records.length,
  });

  let upserted = 0;
  let failed = 0;
  let firstError = null;

  for (const raw of records) {
    try {
      const { propertyId, externalId } = await handleRecord(raw, { connectorId: connector.id });
      upserted++;
      await emitAndWait("PropertyIngested", {
        correlationId,
        ingestionRunId: ingestionRun.id,
        propertyId,
        stockItemId: externalId,
      });
    } catch (err) {
      failed++;
      firstError ??= err.message;
      await emitAndWait("record:failed", {
        correlationId,
        ingestionRunId: ingestionRun.id,
        error: err.message,
      });
    }
  }

  const status = failed === 0 ? "SUCCESS" : upserted === 0 ? "FAILED" : "PARTIAL_FAILURE";
  // Full per-record detail already lives in AuditLog (record:failed events);
  // this is just enough for the run row itself to be informative at a
  // glance — e.g. from a list view — without always drilling into the
  // audit trail. `firstError` since one string field can't hold N distinct
  // failure reasons for a multi-record run.
  const errorMessage =
    failed > 0 ? (records.length > 1 ? `${failed}/${records.length} records failed: ${firstError}` : firstError) : null;
  const finished = await prisma.ingestionRun.update({
    where: { id: ingestionRun.id },
    data: { status, recordsUpserted: upserted, recordsFailed: failed, errorMessage, finishedAt: new Date() },
  });

  await emitAndWait("run:finished", {
    correlationId,
    ingestionRunId: ingestionRun.id,
    status,
    stage: "ingest",
    source: connectorType,
    recordsFetched: records.length,
    recordsUpserted: upserted,
    recordsFailed: failed,
  });

  return finished;
}
