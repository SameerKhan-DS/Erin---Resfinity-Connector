// In-process cache of the shaped canonical property dataset. The read-load
// test (plan.md) measured the actual cost here: 8 separate SQL round trips
// per request plus real CPU work inside Prisma's native query engine
// deserializing the joined/nested result — identical work regardless of
// which filters/format a given request asks for, so redoing it from scratch
// on every concurrent request was the real waste, not query shape or DB
// round-trip count (both of those were tried and measured first).
//
// A plain module-level variable is the whole cache — this is one Node
// process, not a cluster, so there's no cross-process consistency to solve,
// and JS's single-threaded execution means no locking is needed around the
// read/write below.
import { prisma } from "../sol/db.js";
import { shapeProperty } from "./shapeProperty.js";
import { bus } from "../sol/eventBus.js";

let cache = null; // ShapedProperty[] | null — null means "not populated, or invalidated"
let inflight = null; // Promise<ShapedProperty[]> | null — shared by concurrent cache-miss callers

async function fetchAndShape() {
  const rows = await prisma.property.findMany({
    include: {
      location: { include: { parent: { include: { parent: true } } } },
      propertyType: true,
      taxonomies: { include: { taxonomy: true } },
      pricing: true,
      availability: true,
    },
  });
  return rows.map(shapeProperty);
}

export async function getShapedProperties() {
  if (cache) return cache;
  // Without sharing one in-flight fetch, a burst of concurrent requests
  // arriving while the cache is cold (right after an invalidation) would
  // each kick off their own full fetch+shape — exactly the pileup this
  // cache exists to prevent, just moved to the "cold" case instead of gone.
  if (!inflight) {
    inflight = fetchAndShape()
      .then((shaped) => {
        cache = shaped;
        return shaped;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

// Fires once per record actually persisted, for every ingestion operation
// (search's bulk records, detail_pricing's single record, blackout_dates'
// single record — see ingestionPipeline.js) — complete coverage of every
// way Property/Pricing/Availability can change today. A bulk search run
// fires this many times in a row; each call here is just a cheap null
// assignment, so that's harmless — the next read lazily repopulates once.
bus.on("PropertyIngested", () => {
  cache = null;
});
