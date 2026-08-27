import { pickVillaPrice } from "../transform/erinTransform.js";

export function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Converts one archived raw Erin JSON response into Resfinity's real Hotel
 * Api (Xml) shopping-response shape: response > transaction > segment[] >
 * hotel@attrs, date@attrs, tags/tag, rates > rate > name, room@attrs,
 * meal@attrs, occupancy/pax@attrs, price, availability.
 *
 * meal-type codes and the <price>/<availability> element placement are our
 * best-effort convention (see resfinityTransform.js), not a verified
 * Resfinity field-level spec. Villas also don't map cleanly onto a
 * "meal type" — SC (self-catering) for villa-only bookings, RO as a
 * placeholder for package bookings that bundle more than just the stay.
 *
 * This is format conversion only — actually pushing the result to
 * Resfinity's push API is explicitly out of scope for now (LATER).
 */
export function erinToResfinityXml(rawErinResponse, requestParams = {}) {
  const documents = rawErinResponse?.contentDocumentsAndAggregations?.documents ?? [];

  const segmentsXml = documents
    .map((doc) => {
      const priced = pickVillaPrice(doc, requestParams.checkIn);
      if (!priced) return null;

      const destination = doc.countryRegionName ?? doc.resortName ?? doc.countryName;

      return `    <segment>
      <hotel name="${escapeXml(doc.accommodationName)}" mh="E${escapeXml(doc.stockItemId)}"/>
      <date from="${escapeXml(requestParams.checkIn ?? "")}" to="${escapeXml(requestParams.checkOut ?? "")}"/>
      <tags>
        <tag>${escapeXml(destination ?? "")}</tag>
      </tags>
      <rates>
        <rate num="1">
          <name>Whole Villa</name>
          <room type="Whole Villa"/>
          <meal type="${priced.isVillaOnly ? "SC" : "RO"}"/>
          <occupancy>
            <pax type="ADT" count="${escapeXml(requestParams.guests ?? "")}"/>
          </occupancy>
          <price currency="${escapeXml(requestParams.currency ?? "GBP")}">${priced.price.toFixed(2)}</price>
          <availability>1</availability>
        </rate>
      </rates>
    </segment>`;
    })
    .filter(Boolean)
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<response contract="test.api.resfinity-poc" agency="100000" id="ERIN-${Date.now()}">
  <transaction name="hotels" status="OK">
${segmentsXml}
  </transaction>
</response>
`;
}
