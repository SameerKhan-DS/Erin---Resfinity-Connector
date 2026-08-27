// Wraps one projection request with the same IngestionRun/AuditLog trail
// ingestion uses (IngestionRun's own schema comment: "One row per ingestion
// or projection pass") — reuses run:started/run:finished, the same events
// sol/subscribers/auditSubscriber.js already listens for, rather than
// building a second audit mechanism.
//
// ConnectorConfig.role=CONSUMER rows track WHICH FORMAT was rendered
// (unchanged). Phase 9 added real consumer identity on top: when the
// request came from an authenticated Consumer, `consumerId` records WHO
// asked, alongside — not instead of — the format fact. Phase 10 added
// `adminId` alongside that — set when the request came from a logged-in
// admin's browser session (e.g. the Projection tab's Sandbox mode),
// independent of and compatible with `consumerId` — a request can carry
// both (an admin testing a specific consumer's real credentials) or either
// alone.
import { randomUUID } from "node:crypto";
import { prisma } from "../sol/db.js";
import { emitAndWait } from "../sol/eventBus.js";

// The known CONSUMER-role connector rows (canonical/resfinity) are already
// guaranteed to exist by seedKnownConnectors() at server boot — re-running a
// full upsert against the same row on every single request was pure waste
// (measured: a real DB round trip every request for a row that never
// changes in between). Cached in memory instead, populated on first use per
// format and reused for the life of the process.
const connectorCache = new Map();

async function ensureConsumerConnector(format) {
  if (connectorCache.has(format)) {
    return connectorCache.get(format);
  }
  const connector = await prisma.connectorConfig.upsert({
    where: { type_role: { type: format, role: "CONSUMER" } },
    create: { type: format, role: "CONSUMER", label: `Consumer projection (${format})`, enabled: true },
    update: {},
  });
  connectorCache.set(format, connector);
  return connector;
}

/**
 * @param {object} params
 * @param {string} params.format - "canonical" | "resfinity" | future formats
 * @param {object} params.requestParams - stored on the IngestionRun for traceability
 * @param {string} [params.consumerId] - set when an authenticated Consumer made this request
 * @param {string} [params.adminId] - set when a logged-in admin's session made this request
 * @param {() => Promise<{result: any, count: number}>} params.run - the actual query+shape+rules work
 * @returns {Promise<{result: any, correlationId: string}>}
 */
export function withProjectionAudit({ format, requestParams, consumerId, adminId, run }) {
  const correlationId = randomUUID();

  // Start the real work immediately — it doesn't depend on the connector
  // upsert or IngestionRun row below, so there's no reason to make the
  // caller wait behind them first (previously this was fully sequential:
  // connector -> IngestionRun.create -> emitAndWait -> THEN run()).
  const resultPromise = run();

  // Audit bookkeeping (IngestionRun row + run:started/run:finished) happens
  // in the background — the caller only waits on `resultPromise`. Safe
  // because this is a long-lived Express process, not a short CLI script
  // that might exit before these writes land (see eventBus.js's own comment
  // on why THAT context does need to await this).
  recordAudit({ format, requestParams, consumerId, adminId, correlationId, resultPromise }).catch((err) =>
    console.error("[projectionAudit] background audit write failed:", err)
  );

  return resultPromise.then(({ result }) => ({ result, correlationId }));
}

async function recordAudit({ format, requestParams, consumerId, adminId, correlationId, resultPromise }) {
  const connector = await ensureConsumerConnector(format);
  const ingestionRun = await prisma.ingestionRun.create({
    data: {
      correlationId,
      connectorId: connector.id,
      consumerId: consumerId ?? null,
      adminId: adminId ?? null,
      operation: `projection:${format}`,
      status: "RUNNING",
      requestParams,
    },
  });

  await emitAndWait("run:started", {
    correlationId,
    ingestionRunId: ingestionRun.id,
    operation: `projection:${format}`,
    stage: "project",
    source: format,
    recordsFetched: 0,
  });

  try {
    const { count } = await resultPromise;
    await prisma.ingestionRun.update({
      where: { id: ingestionRun.id },
      data: { status: "SUCCESS", recordsFetched: count, recordsUpserted: count, finishedAt: new Date() },
    });
    await emitAndWait("run:finished", {
      correlationId,
      ingestionRunId: ingestionRun.id,
      status: "SUCCESS",
      stage: "project",
      source: format,
      recordsFetched: count,
      recordsUpserted: count,
      recordsFailed: 0,
    });
  } catch (err) {
    await prisma.ingestionRun.update({
      where: { id: ingestionRun.id },
      data: { status: "FAILED", errorMessage: err.message, finishedAt: new Date() },
    });
    await emitAndWait("run:finished", {
      correlationId,
      ingestionRunId: ingestionRun.id,
      status: "FAILED",
      stage: "project",
      source: format,
      recordsFetched: 0,
      recordsUpserted: 0,
      recordsFailed: 1,
    });
  }
}
