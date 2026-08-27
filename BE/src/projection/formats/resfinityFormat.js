import { escapeXml } from "../../archive/erinToResfinityXml.js";

// Resfinity's real Hotel Api (Xml) shape — response > transaction >
// segment[] > hotel@attrs, tags/tag, rates > rate[] > name, room@attrs,
// meal@attrs, price, availability — same target shape as
// archive/erinToResfinityXml.js (which converts one archived raw Erin
// response), but sourced here from the canonical DB model instead: one
// <segment> per Property, one <rate> per real Pricing row (not just a
// single search-time price), with real per-(date,duration) availability
// looked up from the Availability table rather than assumed.
//
// Still a stub per Phase 4's scope — this only builds the XML payload and
// stops there; no live HTTP push to Resfinity.
function rateXml(pricing, availabilityByKey) {
  const isAvailable = availabilityByKey.get(`${pricing.date}::${pricing.duration}`) ?? null;
  return `        <rate>
          <name>Whole Villa</name>
          <room type="Whole Villa"/>
          <meal type="${pricing.isPackage ? "RO" : "SC"}"/>
          <date from="${escapeXml(pricing.date)}" duration="${pricing.duration}"/>
          <price currency="${escapeXml(pricing.currency)}">${pricing.totalPrice.toFixed(2)}</price>
          <availability>${isAvailable === null ? "unknown" : isAvailable ? 1 : 0}</availability>
        </rate>`;
}

function segmentXml(property) {
  const destination = property.location.resort ?? property.location.region ?? property.location.country ?? "";
  const availabilityByKey = new Map(
    property.availability.map((a) => [`${a.date}::${a.duration}`, a.isAvailable])
  );
  const rates = property.pricing.map((p) => rateXml(p, availabilityByKey)).join("\n");

  return `    <segment>
      <hotel name="${escapeXml(property.name)}" mh="SOL${escapeXml(property.id)}" cat="${escapeXml(property.propertyType?.tier ?? "")}"/>
      <tags>
        <tag>${escapeXml(destination)}</tag>
      </tags>
      <rates>
${rates}
      </rates>
    </segment>`;
}

export const resfinityFormat = {
  format: "resfinity",
  contentType: "application/xml",
  serialize(properties, meta) {
    const segments = properties.map(segmentXml).join("\n");
    return `<?xml version="1.0" encoding="UTF-8"?>
<response contract="sol.projection" agency="100000" id="SOL-${meta.generatedAt}">
  <transaction name="hotels" status="OK" count="${meta.count}">
${segments}
  </transaction>
</response>
`;
  },
};
