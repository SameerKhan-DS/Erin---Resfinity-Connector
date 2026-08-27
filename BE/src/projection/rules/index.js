/**
 * Consumer Projection's own lightweight rule pipeline — same shape as
 * sol/rules/index.js (an ordered array of pure functions reduced over the
 * data), but a deliberately separate module: ingestion rules operate on one
 * record being canonicalized, projection rules operate on the whole
 * already-canonical array being filtered/shaped for a consumer. Different
 * jobs, kept as different pipelines rather than sharing one.
 */
export function runRules(properties, rules) {
  return rules.reduce((acc, rule) => rule(acc), properties);
}

export { filterActiveOnly } from "./filterActiveOnly.js";
export { filterByLocation } from "./filterByLocation.js";
export { filterByAvailability } from "./filterByAvailability.js";
export { filterByPriceDate } from "./filterByPriceDate.js";
