// ERIN's price/discount/supplement figures come back in pence (confirmed
// against real TTS response shapes — villa_response_format.md gotcha #4);
// canonical Pricing stores major currency units. Everything downstream
// (computePriceTotals, persistence) assumes this has already run.
export function normalizeMoney(record) {
  return {
    ...record,
    pricing: record.pricing.map((p) => ({
      ...p,
      price: p.price / 100,
      includedDiscounts: (p.includedDiscounts ?? 0) / 100,
      includedSupplements: (p.includedSupplements ?? 0) / 100,
    })),
  };
}
