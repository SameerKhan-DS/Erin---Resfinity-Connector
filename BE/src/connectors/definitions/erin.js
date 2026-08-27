import { erinTransform } from "../../transform/erinTransform.js";
import { saveRawResponse } from "../../archive/erinArchive.js";

// No hardcoded fallback: this is a live credential, so it must come from the
// environment (.env locally), not from source.
const ERIN_BASE_URL = process.env.ERIN_BASE_URL;
const ERIN_API_KEY = process.env.ERIN_API_KEY;
if (!ERIN_API_KEY) {
  throw new Error("ERIN_API_KEY environment variable is required to use the Erin connector");
}
// Note: these paths deliberately omit the "/api" prefix seen in the TTS
// wrapper's URL whitelist (e.g. "/api/open/search/content/get/by/aggregated/
// content/search") — ERIN_BASE_URL already supplies that prefix, matching
// SEARCH_PATH below (already confirmed working in production against real
// ERIN credentials before this POC upgrade started).
const SEARCH_PATH = "/open/search/content/get/by/aggregated/content/search";
const DETAIL_PRICING_PATH = "/search/prices";
const BLACKOUT_DATES_PATH = "/open/search/get/blackout/dates";

// ERIN's real detail-pricing endpoint expects "YYYY-MM-DDTHH:mm:ss" (no
// milliseconds, no "Z") — confirmed via the real frontend's UTILS.currentDate
// (villa_details/src/utils/utils.js: dayjs().format("YYYY-MM-DDTHH:mm:ss")).
// `.toISOString()` produces a different shape (ms + "Z") that got a bare
// 400 with no error detail — same class of pickiness the search endpoint is
// already known for (see the comment on erinConnectorType below).
function currentTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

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

// Shared HTTP mechanics for every Erin call: timeout/abort, JSON parsing,
// and the response.ok / payload.success double-check (both wrappers this
// project has confirmed can return HTTP 200 with a failure payload, or a
// non-200 with error detail nested inconsistently — see extractErrorDetail).
// Extracted once three call sites needed it (search, detail pricing,
// blackout dates) rather than duplicated three times.
async function postToErin(path, body) {
  const timeoutMs = Number(process.env.ERIN_TIMEOUT_MS) || 10000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(`${ERIN_BASE_URL}${path}`, {
      method: "POST",
      headers: { "x-api-key": ERIN_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error(`Erin connector: request timed out after ${timeoutMs}ms (${path})`);
    }
    throw new Error(`Erin connector: network error calling Erin API - ${err.message} (${path})`);
  } finally {
    clearTimeout(timer);
  }

  const rawText = await response.text();
  let payload;
  try {
    payload = rawText ? JSON.parse(rawText) : {};
  } catch {
    throw new Error(`Erin connector: non-JSON response (status ${response.status}, ${path})`);
  }

  if (!response.ok) {
    throw new Error(
      `Erin connector: HTTP ${response.status} - ${extractErrorDetail(payload) || response.statusText} (${path})`
    );
  }
  if (payload.success === false) {
    throw new Error(`Erin connector: API reported failure - ${extractErrorDetail(payload) || "unknown error"} (${path})`);
  }

  return payload;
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
// The actual search HTTP call, with no archiving side effect — SOL's
// ingestion pipeline calls this directly (it has its own audit trail,
// IngestionRun/AuditLog, and shouldn't also silently write into the old
// lowdb Erin Archive, a completely separate system it doesn't otherwise
// touch). `erinConnectorType.fetch` below wraps this with the archive call,
// preserved for the old live-search flow exactly as it worked before.
export async function fetchErinSearch(params) {
  const nights = computeNights(params.checkIn, params.checkOut);
  const occupancy = Number(params.guests) > 0 ? Number(params.guests) : 1;
  const pageSize = Number(process.env.ERIN_PAGE_SIZE) || 200;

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

  return postToErin(SEARCH_PATH, body);
}

export const erinConnectorType = {
  type: "erin",
  format: "json",

  async fetch(params) {
    const payload = await fetchErinSearch(params);

    // Point 4: archive every raw Erin response, unconditionally — only this
    // connector-type entry point (the old live-search flow) does this.
    await saveRawResponse({ operation: "search", requestParams: params, rawResponse: payload });

    return payload;
  },

  transform: erinTransform,
};

/**
 * Detail pricing ("PRICE_BREAKDOWN") for one villa — SOL Core Phase 2's
 * first enrichment call. Request shape confirmed against the real
 * Solmar-Villas frontend (villa_details/src/actions/index.js
 * fetchVillaDetails), not the reference doc's illustrative example.
 *
 * Unlike the search endpoint's accommodationOnlyPrices/packagePrices (which
 * are in pence), priceLines[].total here is already in whole currency
 * units — the real frontend reducer never divides these by 100. Do not
 * apply the search-endpoint's normalizeMoney rule to this data.
 */
export async function fetchDetailPricing({ stockItemId, checkIn, adults = 2, children = 0, infants = 0, duration }) {
  const body = {
    channel: 10,
    currencyCode: "GBP",
    echoToken: "Echo me back",
    language: "EN",
    timeStamp: currentTimestamp(),
    transactionIdentifier: "SOL-INGEST",
    searchType: "PRICE_BREAKDOWN",
    stockItemId: Number(stockItemId),
    from: checkIn,
    noAdults: Number(adults),
    noChildren: Number(children),
    noInfants: Number(infants),
    durations: [Number(duration)],
    includeOccupancy: true,
  };
  return postToErin(DETAIL_PRICING_PATH, body);
}

/**
 * Blackout/availability dates for one villa. Request shape confirmed against
 * the real frontend (villa_details/src/queries/index.js `stockInformation`)
 * — the reference doc only documented the response, not this request.
 * Despite the endpoint's name, the response's dateDurations[] lists dates
 * that ARE bookable (with which durations), not dates that are blacked
 * out — confirmed against how the real datepicker consumes this response
 * (Datepicker.js: matches a candidate start date against this list to find
 * its max bookable duration).
 */
export async function fetchBlackoutDates({ stockItemId, packagePrice = false }) {
  const body = { stockItemId: Number(stockItemId), packagePrice };
  return postToErin(BLACKOUT_DATES_PATH, body);
}
