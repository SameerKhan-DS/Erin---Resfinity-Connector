import { Router } from "express";
import "../projection/bootstrap.js"; // side effect: registers the format adapters
import { getFormat, hasFormat, listFormats } from "../projection/formatRegistry.js";
import { getShapedProperties } from "../projection/propertyCache.js";
import {
  runRules,
  filterActiveOnly,
  filterByLocation,
  filterByAvailability,
  filterByPriceDate,
} from "../projection/rules/index.js";
import { withProjectionAudit } from "../projection/projectionAudit.js";
import { requireConsumerAuth } from "../sol/consumerAuth.js";

const router = Router();
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

router.use(requireConsumerAuth);

// GET /api/consumers/properties
//   [?format=canonical|resfinity] [&location=...]
//   [&checkIn=YYYY-MM-DD] [&duration=N]         -- confirmed AVAILABILITY (narrow: only
//                                                   properties enriched via blackout_dates)
//   [&priceDate=YYYY-MM-DD] [&priceDuration=N]  -- has a PRICE QUOTE (broad: any
//                                                   search/detail_pricing-ingested property;
//                                                   priceDate matches within +/-10 days, same
//                                                   tolerance ERIN's own search uses internally —
//                                                   see filterByPriceDate.js)
//
// Reads ONLY from Postgres — never calls ERIN. Requires either a real
// Consumer's HTTP Basic Auth credentials or the internal admin token (see
// consumerAuth.js). `format` defaults to the authenticated consumer's own
// configured preference (or plain "canonical" for the internal-token path,
// which has no consumer identity to default from) — still explicitly
// overridable per request.
router.get("/properties", async (req, res) => {
  const {
    format = req.consumer?.defaultFormat ?? "canonical",
    location,
    checkIn,
    duration,
    priceDate,
    priceDuration,
  } = req.query;

  if (!hasFormat(format)) {
    return res
      .status(400)
      .json({ message: `Unsupported format "${format}" — available: ${listFormats().join(", ")}` });
  }
  // Previously, an unparseable `duration` silently disabled the whole
  // availability filter (filterByAvailability treats a falsy duration as
  // "no filter requested") — a caller could think they'd filtered by
  // availability and actually gotten everything back. Now it's a clear 400.
  if (duration !== undefined && (!Number.isInteger(Number(duration)) || Number(duration) <= 0)) {
    return res.status(400).json({ message: "duration must be a positive integer" });
  }
  if (checkIn !== undefined && !DATE_RE.test(checkIn)) {
    return res.status(400).json({ message: "checkIn must be a valid date in YYYY-MM-DD format" });
  }
  if (priceDuration !== undefined && (!Number.isInteger(Number(priceDuration)) || Number(priceDuration) <= 0)) {
    return res.status(400).json({ message: "priceDuration must be a positive integer" });
  }
  if (priceDate !== undefined && !DATE_RE.test(priceDate)) {
    return res.status(400).json({ message: "priceDate must be a valid date in YYYY-MM-DD format" });
  }
  // checkIn/duration and priceDate/priceDuration are each independent pairs,
  // not a package deal — see filterByAvailability.js/filterByPriceDate.js.
  // Either field in a pair is a legitimate query on its own.

  try {
    const { result: properties } = await withProjectionAudit({
      format,
      consumerId: req.consumer?.id,
      adminId: req.admin?.id,
      requestParams: { location, checkIn, duration, priceDate, priceDuration },
      run: async () => {
        const shaped = await getShapedProperties();
        const filtered = runRules(shaped, [
          filterActiveOnly,
          (props) => filterByLocation(props, { location }),
          (props) => filterByAvailability(props, { checkIn, duration: duration ? Number(duration) : undefined }),
          (props) =>
            filterByPriceDate(props, {
              priceDate,
              priceDuration: priceDuration ? Number(priceDuration) : undefined,
            }),
        ]);

        return { result: filtered, count: filtered.length };
      },
    });

    const adapter = getFormat(format);
    const body = adapter.serialize(properties, {
      version: "v1",
      generatedAt: new Date().toISOString(),
      count: properties.length,
    });

    res.type(adapter.contentType);
    if (typeof body === "string") {
      res.send(body);
    } else {
      res.json(body);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message ?? "Projection failed" });
  }
});

export default router;
