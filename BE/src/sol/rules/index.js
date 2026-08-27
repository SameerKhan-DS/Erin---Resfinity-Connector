/**
 * Lightweight rule pipeline: an ordered array of pure `(record) => record`
 * functions, no rules-engine dependency. Each rule only touches the
 * `pricing[]` entries on the canonical intermediate record produced by
 * canonicalize.js.
 */
export function runRules(record, rules) {
  return rules.reduce((acc, rule) => rule(acc), record);
}

export { normalizeMoney } from "./normalizeMoney.js";
export { computePriceTotals } from "./computePriceTotals.js";
export { aggregatePriceLines } from "./aggregatePriceLines.js";
