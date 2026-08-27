// Optional, consumer-supplied filter — keeps only properties with a real
// Availability row (from Phase 2's blackout-dates ingestion) matching what
// was asked for. `checkIn` and `duration` are independent, not a package
// deal: "available for 7 nights" (any start date) and "available on this
// date" (any duration) are both legitimate queries on their own, not just
// the exact (date, duration) pair when both are given. Only ever applies to
// the small number of properties actually enriched with that call so far —
// most properties will have no Availability rows at all yet, and are
// correctly excluded when this filter is active (absence isn't assumed
// "available").
export function filterByAvailability(properties, { checkIn, duration }) {
  if (!checkIn && !duration) return properties;
  return properties.filter((p) =>
    p.availability.some((a) => {
      if (checkIn && a.date !== checkIn) return false;
      if (duration && a.duration !== duration) return false;
      return a.isAvailable;
    })
  );
}
