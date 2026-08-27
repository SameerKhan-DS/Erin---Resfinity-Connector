// Optional, consumer-supplied filter — matches against any level of the
// flattened location chain (resort, region, or country), case-insensitive.
export function filterByLocation(properties, { location }) {
  if (!location) return properties;
  const needle = location.trim().toLowerCase();
  return properties.filter((p) => {
    const names = [p.location.resort, p.location.region, p.location.country].filter(Boolean);
    return names.some((name) => name.toLowerCase() === needle);
  });
}
