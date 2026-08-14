const ERIN_BASE_URL = process.env.ERIN_BASE_URL || "https://solmarvillas-sabt-uat.erin.tts.io/api";
const ERIN_API_KEY = process.env.ERIN_API_KEY;
const SYSTEM_INFO_PATH = "/open/search/get/system/information";

// Erin's own destination list doesn't change often, and the raw response is
// large (huge per-resort date arrays we don't need), so cache the distilled
// country -> region list rather than refetching on every dropdown load.
const CACHE_TTL_MS = 60 * 60 * 1000;
let cache = null;
let cacheExpiry = 0;

/**
 * Real, currently-bookable destinations Erin supports, grouped by country.
 * There's no reliable way to filter Erin's search API server-side by
 * location (every field name we tried returns a bare 400), so this list is
 * used two ways: to populate the location dropdown, and by erinTransform.js
 * to filter the unfiltered search results down to the selected region after
 * the fact.
 */
export async function listErinDestinations() {
  if (cache && Date.now() < cacheExpiry) return cache;
  if (!ERIN_API_KEY) return [];

  const res = await fetch(`${ERIN_BASE_URL}${SYSTEM_INFO_PATH}`, {
    headers: { "x-api-key": ERIN_API_KEY },
  });
  if (!res.ok) throw new Error(`Erin system information failed: ${res.status}`);
  const data = await res.json();

  const byCountry = new Map();
  for (const country of data.countries ?? []) {
    const regions = new Set();
    for (const area of country.countryAreas ?? []) {
      for (const region of area.countryRegions ?? []) {
        regions.add(region.name.trim());
      }
    }
    if (regions.size > 0) {
      byCountry.set(country.name.trim(), Array.from(regions).sort());
    }
  }

  cache = Array.from(byCountry.entries())
    .map(([country, regions]) => ({ country, regions }))
    .sort((a, b) => a.country.localeCompare(b.country));
  cacheExpiry = Date.now() + CACHE_TTL_MS;
  return cache;
}
