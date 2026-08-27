// Maps one fetchDetailPricing() response into the intermediate shape the
// aggregatePriceLines rule + persistDetailPricing expect. `raw` here is
// `{ stockItemId, duration, checkIn, payload }`, not the API payload alone —
// we already know which property/duration/date we asked for, so this
// doesn't rely on the response echoing them back. Verified against a real
// response: `breakdown.from`/`breakdown.duration` are NOT actually present
// in what ERIN returns (unlike the reference doc's illustrative example) —
// the initial version of this function trusted `breakdown.from` and it
// produced a null date, which persist.js then turned into an invalid
// Date and failed on every record. Request-supplied values are the only
// reliable source for both.
export function canonicalizeDetailPricing({ stockItemId, duration, checkIn, payload }) {
  const breakdown = payload?.priceBreakDowns?.[0];
  if (!breakdown) {
    throw new Error(`no priceBreakDowns in detail pricing response for stockItemId ${stockItemId}`);
  }

  return {
    externalId: String(stockItemId),
    date: breakdown.from ?? checkIn,
    duration: breakdown.duration ?? duration,
    lineItems: breakdown.priceLines ?? [],
    occupancy: {
      adults: breakdown.maxOccupancyAdult ?? null,
      children: breakdown.maxOccupancyChild ?? null,
      infants: breakdown.maxOccupancyInfant ?? null,
    },
  };
}
