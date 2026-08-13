import { escapeXml } from "./xmlEscape.js";

const MINOR_UNITS_DIVISOR = 100; // see ttsTransform.js — TTS prices are in pence, not pounds

/**
 * Converts one archived raw TTS JSON response into Resfinity's XML shape,
 * mirroring erinToResfinityXml.js's output exactly so both feed the same
 * (future) push pipeline. Uses the same field mapping as ttsTransform.js.
 *
 * TTS's raw response carries no checkIn/checkOut dates of its own (only
 * `duration` per document), so they're taken from the archived record's
 * requestParams instead.
 */
export function ttsToResfinityXml(rawTtsResponse, requestParams) {
  const documents = rawTtsResponse?.contentDocumentsAndAggregations?.documents || [];
  const currency = rawTtsResponse?.currencyCode || "GBP";

  const hotelsXml = documents
    .map((doc) => {
      const rates = [];
      const packagePrice = doc?.packagePrices?.[0]?.price;
      const accomPrice = doc?.accommodationOnlyPrices?.[0]?.price;

      if (typeof packagePrice === "number" && packagePrice > 0) {
        rates.push({ board: "Package (Flights Incl.)", price: packagePrice / MINOR_UNITS_DIVISOR });
      }
      if (typeof accomPrice === "number" && accomPrice > 0) {
        rates.push({ board: "Accommodation Only", price: accomPrice / MINOR_UNITS_DIVISOR });
      }
      if (rates.length === 0) return null;

      const ratesXml = rates
        .map(
          (rate) => `        <rate>
          <room_type>Whole Villa</room_type>
          <board>${escapeXml(rate.board)}</board>
          <currency>${escapeXml(currency)}</currency>
          <net_price>${rate.price.toFixed(2)}</net_price>
          <availability>1</availability>
        </rate>`
        )
        .join("\n");

      return `    <hotel>
      <code>${escapeXml(doc.stockItemId)}</code>
      <name>${escapeXml(doc.accommodationName || `Villa ${doc.stockItemId}`)}</name>
      <rates>
${ratesXml}
      </rates>
    </hotel>`;
    })
    .filter(Boolean)
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<ShoppingResponse>
  <checkIn>${escapeXml(requestParams?.checkIn ?? "")}</checkIn>
  <checkOut>${escapeXml(requestParams?.checkOut ?? "")}</checkOut>
  <guests>${requestParams?.guests ?? ""}</guests>
  <hotels>
${hotelsXml}
  </hotels>
</ShoppingResponse>
`;
}
