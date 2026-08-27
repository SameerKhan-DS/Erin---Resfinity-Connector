// Single dispatch point for "run one SOL ingestion operation against ERIN",
// shared by the admin HTTP trigger (routes/solAdmin.js) and the manual
// scripts (runErinIngestion.js) — the fetch + canonicalize + rules +
// persist wiring for each operation lives here exactly once.
//
// Only ERIN exists as a SOL source today, so this is deliberately
// ERIN-specific rather than a generic connector-type registry (the
// pre-existing connectors/registry.js pattern is the right shape for that,
// but building it for one real connector would be premature — worth
// revisiting once/if a second SOL source connector shows up).
import { fetchErinSearch, fetchDetailPricing, fetchBlackoutDates } from "../connectors/definitions/erin.js";
import { runIngestion } from "./ingestionPipeline.js";
import { canonicalizeDetailPricing } from "./canonicalizeDetailPricing.js";
import { canonicalizeAvailability } from "./canonicalizeAvailability.js";
import { persistDetailPricing, persistAvailability } from "./persist.js";
import { runRules, aggregatePriceLines } from "./rules/index.js";
import { prisma } from "./db.js";

const SUPPORTED_OPERATIONS = ["search", "detail_pricing", "blackout_dates"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Basic shape validation at the API boundary, not just relying on whatever
// error a deep function happens to throw later (e.g. erin.js's own date
// parsing) — a caller gets told what's wrong with THEIR input immediately,
// with a message about their input, not an incidental error from three
// layers down.
function isValidDate(value) {
  return typeof value === "string" && DATE_RE.test(value) && !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime());
}

function isPositiveInteger(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0;
}

function isNonNegativeInteger(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 0;
}

/**
 * @returns {Promise<{run: object, records: object[]}>} the finished
 *   IngestionRun row, plus the raw records it processed (so a caller that
 *   just ran "search" can pick a target property for follow-up enrichment
 *   without a second live fetch).
 */
export async function runErinOperation({ operation, params = {}, adminId }) {
  if (!SUPPORTED_OPERATIONS.includes(operation)) {
    throw new Error(`Unsupported operation "${operation}" — must be one of: ${SUPPORTED_OPERATIONS.join(", ")}`);
  }

  if (operation === "search") {
    const { checkIn, checkOut, guests } = params;
    if (!checkIn || !checkOut) {
      throw new Error("search operation requires checkIn and checkOut");
    }
    if (!isValidDate(checkIn) || !isValidDate(checkOut)) {
      throw new Error("checkIn and checkOut must be valid dates in YYYY-MM-DD format");
    }
    if (checkOut <= checkIn) {
      throw new Error("checkOut must be after checkIn");
    }
    if (guests !== undefined && !isPositiveInteger(guests)) {
      throw new Error("guests must be a positive integer");
    }
    // Not erinConnectorType.fetch() — that archives to the old lowdb Erin
    // Archive (a separate system SOL doesn't otherwise touch). SOL has its
    // own audit trail (IngestionRun/AuditLog) for this instead.
    const payload = await fetchErinSearch({ checkIn, checkOut, guests });
    const records = payload?.contentDocumentsAndAggregations?.documents ?? [];
    const run = await runIngestion({ connectorType: "erin", operation: "search", records, requestParams: params, adminId });
    return { run, records };
  }

  if (operation === "detail_pricing") {
    const { stockItemId, checkIn, duration, adults, children, infants } = params;
    if (!stockItemId || !checkIn || !duration) {
      throw new Error("detail_pricing operation requires stockItemId, checkIn, and duration");
    }
    if (!isPositiveInteger(stockItemId)) {
      throw new Error("stockItemId must be a positive integer");
    }
    if (!isValidDate(checkIn)) {
      throw new Error("checkIn must be a valid date in YYYY-MM-DD format");
    }
    if (!isPositiveInteger(duration)) {
      throw new Error("duration must be a positive integer (nights)");
    }
    if (adults !== undefined && !isPositiveInteger(adults)) {
      throw new Error("adults must be a positive integer");
    }
    if (children !== undefined && !isNonNegativeInteger(children)) {
      throw new Error("children must be a non-negative integer");
    }
    if (infants !== undefined && !isNonNegativeInteger(infants)) {
      throw new Error("infants must be a non-negative integer");
    }
    const payload = await fetchDetailPricing({ stockItemId, checkIn, duration, adults, children, infants });
    const records = [{ stockItemId, duration, checkIn, payload }];
    const run = await runIngestion({
      connectorType: "erin",
      operation: "detail_pricing",
      records,
      requestParams: params,
      adminId,
      handleRecord: async (raw, { connectorId }) => {
        let canonical = canonicalizeDetailPricing(raw);
        canonical = runRules(canonical, [aggregatePriceLines]);
        const propertyId = await persistDetailPricing({ prisma, connectorId, canonical });
        return { propertyId, externalId: canonical.externalId };
      },
    });
    return { run, records };
  }

  // operation === "blackout_dates"
  const { stockItemId, packagePrice } = params;
  if (!stockItemId) {
    throw new Error("blackout_dates operation requires stockItemId");
  }
  if (!isPositiveInteger(stockItemId)) {
    throw new Error("stockItemId must be a positive integer");
  }
  const payload = await fetchBlackoutDates({ stockItemId, packagePrice });
  const records = [{ stockItemId, payload }];
  const run = await runIngestion({
    connectorType: "erin",
    operation: "blackout_dates",
    records,
    requestParams: params,
    adminId,
    handleRecord: async (raw, { connectorId }) => {
      const canonical = canonicalizeAvailability(raw);
      const propertyId = await persistAvailability({ prisma, connectorId, canonical });
      return { propertyId, externalId: canonical.externalId };
    },
  });
  return { run, records };
}
