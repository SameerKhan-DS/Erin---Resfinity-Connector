// Maps one fetchBlackoutDates() response into one Availability row per
// (date, duration) pair the response lists as bookable. No rule pipeline
// needed here — no money involved, just a direct reshape.
export function canonicalizeAvailability({ stockItemId, payload }) {
  const entries = payload?.dateDurations ?? [];
  return {
    externalId: String(stockItemId),
    availability: entries.flatMap(({ date, durations }) =>
      (durations ?? []).map((duration) => ({ date, duration, isAvailable: true }))
    ),
  };
}
