import { Router } from "express";
import { runSearch } from "../connectors/index.js";
import { aggregate } from "../aggregation/aggregate.js";

const router = Router();

router.post("/", async (req, res) => {
  const start = Date.now();
  const params = req.body ?? {};

  const { results, errors } = await runSearch(params);
  const aggregated = aggregate(results, { sortBy: params.sortBy, board: params.board });

  const bySupplier = {};
  for (const hotel of aggregated.hotels) {
    for (const supplier of hotel.suppliers) {
      bySupplier[supplier.name] = (bySupplier[supplier.name] || 0) + 1;
    }
  }
  console.log(
    `[search] merged result: ${aggregated.totalHotels} hotel(s) total, by supplier:`,
    bySupplier,
    errors.length ? `| connector errors: ${JSON.stringify(errors)}` : ""
  );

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
