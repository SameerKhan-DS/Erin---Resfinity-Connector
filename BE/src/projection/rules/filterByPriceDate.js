// Optional, consumer-supplied filter — a DIFFERENT, deliberately broader
// question than filterByAvailability.js: "does this property have a price
// quote for this date/duration" (Pricing, populated by every search/
// detail_pricing ingestion — most properties have this) vs. "is this
// property CONFIRMED bookable on this date" (Availability, populated only
// by blackout_dates — today only a small handful of properties have any).
// priceDuration stays exact — a caller asking for a 7-night quote shouldn't
// silently get an 8-night one back. priceDate gets a +/- tolerance window
// instead of exact match, mirroring ERIN's own real search behavior
// (erinOperations.js's search call uses `plusMinusDays: 10` for the same
// reason: Pricing rows are discrete points ERIN happened to return, not a
// continuous calendar, so exact-date matching misses real nearby results a
// normal booking-site search would still surface).
const DEFAULT_TOLERANCE_DAYS = 10;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function filterByPriceDate(properties, { priceDate, priceDuration, priceDateToleranceDays = DEFAULT_TOLERANCE_DAYS }) {
  if (!priceDate && !priceDuration) return properties;
  return properties.filter((p) =>
    p.pricing.some((pr) => {
      if (priceDate) {
        const diffDays = Math.abs(new Date(pr.date) - new Date(priceDate)) / MS_PER_DAY;
        if (diffDays > priceDateToleranceDays) return false;
      }
      if (priceDuration && pr.duration !== priceDuration) return false;
      return true;
    })
  );
}
