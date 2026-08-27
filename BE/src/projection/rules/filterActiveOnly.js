// Always applied, first in the pipeline — a consumer should never see a
// property SOL has marked inactive, regardless of format.
export function filterActiveOnly(properties) {
  return properties.filter((p) => p.status === "ACTIVE");
}
