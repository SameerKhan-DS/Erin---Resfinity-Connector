import { erinTransform } from "../../transform/erinTransform.js";
import { saveRawResponse } from "../../archive/erinArchive.js";

// No hardcoded fallback: this is a live credential, so it must come from the
// environment (.env locally), not from source.
const ERIN_BASE_URL = process.env.ERIN_BASE_URL;
const ERIN_API_KEY = process.env.ERIN_API_KEY;
if (!ERIN_API_KEY) {
  throw new Error("ERIN_API_KEY environment variable is required to use the Erin connector");
}
const SEARCH_PATH = "/open/search/content/get/by/aggregated/content/search";

function computeNights(checkIn, checkOut) {
  const inDate = new Date(`${checkIn}T00:00:00Z`);
  const outDate = new Date(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(inDate.getTime()) || Number.isNaN(outDate.getTime())) {
    throw new Error("Erin connector: invalid checkIn/checkOut date");
  }
  const nights = Math.round((outDate - inDate) / 86400000);
  if (nights <= 0) {
    throw new Error("Erin connector: checkOut must be after checkIn");
  }
  return nights;
}

// Erin's error payload inconsistently nests error details under either
// `errors.errorList` or `error.errorList` depending on the failing endpoint —
// check both instead of assuming one shape.
function extractErrorDetail(payload) {
  const list = payload?.errors?.errorList || payload?.error?.errorList || [];
  if (Array.isArray(list) && list.length) {
    return list.map((e) => e?.description).filter(Boolean).join("; ");
  }
  return null;
}

/**
 * Erin connector type: real HTTP villa-search provider, hitting the same
 * "aggregated open search" endpoint SABT's own search bar calls. Request
 * shape below matches a known-working reference implementation of this same
 * endpoint (see tts.js) — earlier attempts that added channel/currency/
 * language/timeStamp/countrySearch fields and sent dateRange.durations as a
 * bare number instead of an array got a bare 400 from Erin with no detail.
 *
 * location is intentionally not sent — Erin expects structured
 * geographicArea IDs, not free text, and no reliable text->ID mapping is
 * available, so this searches across all destinations for the given
 * dates/occupancy instead of filtering by the location field.
 */
export const erinConnectorType = {
  type: "erin",
  format: "json",

  async fetch(params) {
    const nights = computeNights(params.checkIn, params.checkOut);
    const occupancy = Number(params.guests) > 0 ? Number(params.guests) : 1;
    const pageSize = Number(process.env.ERIN_PAGE_SIZE) || 200;
    const timeoutMs = Number(process.env.ERIN_TIMEOUT_MS) || 10000;

    const body = {
      paging: { page: 1, pageSize, sortBy: "LOW_TO_HIGH" },
      selectedAggregations: [{ field: "maxOccupancy", lte: 99, gte: occupancy }],
      noAdults: occupancy,
      noChildren: 0,
      noInfants: 0,
      generateCarousel: false,
      accommodationType: "VILLA",
      // Erin's villa inventory is weekly-stay oriented and sparse on exact
      // dates — a wide date tolerance (10 is the max Erin allows) makes
      // arbitrary search-form dates far more likely to surface real results.
      dateRange: { dateFrom: params.checkIn, durations: [nights], plusMinusDays: 10 },
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response;
    try {
      response = await fetch(`${ERIN_BASE_URL}${SEARCH_PATH}`, {
        method: "POST",
        headers: { "x-api-key": ERIN_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (err) {
      if (err.name === "AbortError") {
        throw new Error(`Erin connector: request timed out after ${timeoutMs}ms`);
      }
      throw new Error(`Erin connector: network error calling Erin API - ${err.message}`);
    } finally {
      clearTimeout(timer);
    }

    const rawText = await response.text();
    let payload;
    try {
      payload = rawText ? JSON.parse(rawText) : {};
    } catch {
      throw new Error(`Erin connector: non-JSON response (status ${response.status})`);
    }

    if (!response.ok) {
      throw new Error(
        `Erin connector: HTTP ${response.status} - ${extractErrorDetail(payload) || response.statusText}`
      );
    }
    if (payload.success === false) {
      throw new Error(`Erin connector: API reported failure - ${extractErrorDetail(payload) || "unknown error"}`);
    }

    // Point 4: archive every raw Erin response, unconditionally.
    await saveRawResponse({ operation: "search", requestParams: params, rawResponse: payload });

    return payload;
  },

  transform: erinTransform,
};
