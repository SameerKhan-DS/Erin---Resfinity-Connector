import { ttsTransform } from "../../transform/ttsTransform.js";
import { saveRawResponse } from "../../archive/connectorArchive.js";

const TTS_SEARCH_PATH = "/api/open/search/content/get/by/aggregated/content/search";

function computeNights(checkIn, checkOut) {
  const inDate = new Date(`${checkIn}T00:00:00Z`);
  const outDate = new Date(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(inDate.getTime()) || Number.isNaN(outDate.getTime())) {
    throw new Error("TTS connector: invalid checkIn/checkOut date");
  }
  const nights = Math.round((outDate - inDate) / 86400000);
  if (nights <= 0) {
    throw new Error("TTS connector: checkOut must be after checkIn");
  }
  return nights;
}

// The reference TTS integration inconsistently nests error details under
// either `errors.errorList` or `error.errorList` depending on backend
// variant — check both instead of assuming one shape.
function extractErrorDetail(payload) {
  const list = payload?.errors?.errorList || payload?.error?.errorList || [];
  if (Array.isArray(list) && list.length) {
    return list.map((e) => e?.description).filter(Boolean).join("; ");
  }
  return null;
}

/**
 * TTS connector type: real HTTP villa-search provider (as opposed to Erin/
 * Resfinity's local mock files). Auth is a static `x-api-key` header, no
 * OAuth/refresh. See claude-docs/features/rnd/tts-api-integration-prompt.md
 * (Solmar Villa project) for the full reverse-engineered spec this follows.
 */
export const ttsConnectorType = {
  type: "tts",
  format: "json",

  async fetch(params) {
    const baseUrl = process.env.RES_SYSTEM_URL;
    const apiKey = process.env.RES_SYSTEM_KEY;
    if (!baseUrl || !apiKey) {
      throw new Error("TTS connector: RES_SYSTEM_URL/RES_SYSTEM_KEY are not set in environment");
    }

    const nights = computeNights(params.checkIn, params.checkOut);
    const occupancy = Number(params.guests) > 0 ? Number(params.guests) : 1;
    const pageSize = Number(process.env.TTS_PAGE_SIZE) || 200;
    const timeoutMs = Number(process.env.TTS_TIMEOUT_MS) || 10000;

    // location is intentionally not sent — TTS expects structured
    // geographicArea IDs, not free text, and no mapping is available (POC
    // searches across all destinations for the given dates/occupancy).
    const body = {
      paging: { page: 1, pageSize, sortBy: "LOW_TO_HIGH" },
      selectedAggregations: [{ field: "maxOccupancy", lte: 99, gte: occupancy }],
      noAdults: occupancy,
      noChildren: 0,
      noInfants: 0,
      generateCarousel: false,
      accommodationType: "VILLA",
      dateRange: { dateFrom: params.checkIn, durations: [nights], plusMinusDays: 0 },
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response;
    try {
      response = await fetch(`${baseUrl}${TTS_SEARCH_PATH}`, {
        method: "POST",
        headers: { "x-api-key": apiKey, "Content-type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (err) {
      if (err.name === "AbortError") {
        throw new Error(`TTS connector: request timed out after ${timeoutMs}ms`);
      }
      throw new Error(`TTS connector: network error calling TTS API - ${err.message}`);
    } finally {
      clearTimeout(timer);
    }

    const rawText = await response.text();
    let payload;
    try {
      payload = rawText ? JSON.parse(rawText) : {};
    } catch {
      throw new Error(`TTS connector: non-JSON response (status ${response.status})`);
    }

    if (!response.ok) {
      throw new Error(
        `TTS connector: HTTP ${response.status} - ${extractErrorDetail(payload) || response.statusText}`
      );
    }
    if (payload.success === false) {
      throw new Error(`TTS connector: API reported failure - ${extractErrorDetail(payload) || "unknown error"}`);
    }

    // Archive every raw TTS response, unconditionally, mirroring Erin's archive behavior.
    await saveRawResponse({ connectorId: "tts", operation: "search", requestParams: params, rawResponse: payload });

    return payload;
  },

  transform: ttsTransform,
};
