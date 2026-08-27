import { Router } from "express";
import { runSearch } from "../connectors/index.js";
import { aggregate } from "../aggregation/aggregate.js";
import { requireLegacyEnabled } from "../sol/legacyGate.js";

const router = Router();

// Per-route, not router.use(requireLegacyEnabled) — this router is mounted
// at "/api/search", but a blanket router.use() still runs for ANY request
// Express routes into this router via that mount's prefix match, before it
// even checks whether a specific route matched. Applying it per-route is
// the only version that can't accidentally intercept a request meant for a
// different router (found the hard way — see legacyGate.js's own comment
// and plan.md).
router.post("/", requireLegacyEnabled, async (req, res) => {
  const start = Date.now();
  const params = req.body ?? {};

  console.log("[search] request", params);

  const { results, errors } = await runSearch(params);
  const aggregated = aggregate(results, { sortBy: params.sortBy, board: params.board });

  console.log("[search] response", {
    status: results.length > 0 ? "Success" : "Failed",
    totalHotels: aggregated.totalHotels,
    connectors: results.map((r) => r.connectorId),
    connectorErrors: errors,
    ms: Date.now() - start,
  });

  res.json({
    status: results.length > 0 ? "Success" : "Failed",
    meta: {
      totalHotels: aggregated.totalHotels,
      responseTime: `${((Date.now() - start) / 1000).toFixed(3)} sec`,
      connectorErrors: errors,
    },
    // Per-connector raw + canonical output so the FE can render the 5-panel
    // pipeline view (Erin raw / Resfinity raw / canonical / aggregated / unified)
    // from real data instead of static mock text.
    pipeline: {
      connectors: results.map(({ connectorId, label, format, raw, canonical }) => ({
        connectorId,
        label,
        format,
        raw,
        canonical,
      })),
      aggregated,
    },
    data: { hotels: aggregated.hotels },
  });
});

export default router;
