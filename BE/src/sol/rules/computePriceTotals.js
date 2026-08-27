// Mirrors how the real Solmar frontend derives a headline price from TTS's
// price/discount/supplement fields (villa_response_format.md §2c/2d), just
// without the search-time extras (occupancy surcharge flags, flight price)
// that don't apply to ingestion. Must run after normalizeMoney.
export function computePriceTotals(record) {
  return {
    ...record,
    pricing: record.pricing.map((p) => ({
      ...p,
      basePrice: p.price,
      discount: p.includedDiscounts,
      supplement: p.includedSupplements,
      totalPrice: p.price - p.includedDiscounts + p.includedSupplements,
    })),
  };
}
