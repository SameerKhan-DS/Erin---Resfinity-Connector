// Mirrors the real Solmar frontend's own reducer over priceLines
// (villa_details/src/actions/index.js fetchVillaDetails) exactly, so our
// computed totals match what a real user would actually be shown:
// UNIT_PRICE sums to basePrice; SUPPLEMENT/SURCHARGE sum to supplement,
// excluding the "Damage Waiver" line; any *DISCOUNT* type sums to discount.
// Unlike normalizeMoney/computePriceTotals (search-endpoint pence values),
// this operates on values already in whole currency units — do not run
// normalizeMoney before or after this.
export function aggregatePriceLines(record) {
  let basePrice = 0;
  let supplement = 0;
  let discount = 0;

  for (const line of record.lineItems ?? []) {
    const total = Number(line.total) || 0;
    if (line.type === "UNIT_PRICE") {
      basePrice += total;
    } else if ((line.type === "SUPPLEMENT" || line.type === "SURCHARGE") && line.description !== "Damage Waiver") {
      supplement += total;
    } else if (typeof line.type === "string" && line.type.includes("DISCOUNT")) {
      discount += total;
    }
  }

  return {
    ...record,
    basePrice,
    supplement,
    discount,
    totalPrice: basePrice - discount + supplement,
  };
}
