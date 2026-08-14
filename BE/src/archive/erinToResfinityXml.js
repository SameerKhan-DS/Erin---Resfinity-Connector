import { pickVillaPrice } from "../transform/erinTransform.js";

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Converts one archived raw Erin JSON response into Resfinity's XML shape.
 * This is format conversion only — actually pushing the result to Resfinity's
 * push API is explicitly out of scope for now (LATER).
 */
export function erinToResfinityXml(rawErinResponse, requestParams = {}) {
  const documents = rawErinResponse?.contentDocumentsAndAggregations?.documents ?? [];

  const hotelsXml = documents
    .map((doc) => {
      const priced = pickVillaPrice(doc, requestParams.checkIn);
      if (!priced) return null;

      return `    <hotel>
      <code>${escapeXml(doc.stockItemId)}</code>
      <name>${escapeXml(doc.accommodationName)}</name>
      <rates>
        <rate>
          <room_type>Whole Villa</room_type>
          <board>${priced.isVillaOnly ? "Self-Catering" : "Package"}</board>
          <currency>${escapeXml(requestParams.currency ?? "GBP")}</currency>
          <net_price>${priced.price.toFixed(2)}</net_price>
          <availability>1</availability>
        </rate>
      </rates>
    </hotel>`;
    })
    .filter(Boolean)
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<ShoppingResponse>
  <checkIn>${escapeXml(requestParams.checkIn ?? "")}</checkIn>
  <checkOut>${escapeXml(requestParams.checkOut ?? "")}</checkOut>
  <guests>${requestParams.guests ?? ""}</guests>
  <hotels>
${hotelsXml}
  </hotels>
</ShoppingResponse>
`;
}
