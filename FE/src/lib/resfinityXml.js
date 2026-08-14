function escapeXmlAttr(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Reverse of BE's resfinityTransform.js MEAL_TYPE_TO_BOARD — same caveat
// applies: best-effort convention, not a verified Resfinity code table.
const BOARD_TO_MEAL_TYPE = {
  "Room Only": "RO",
  "Bed & Breakfast": "BB",
  "Half Board": "HB",
  "Full Board": "FB",
  "All Inclusive": "AI",
  "Self-Catering": "SC",
};

function mealTypeFromBoard(board) {
  return BOARD_TO_MEAL_TYPE[board] ?? "RO";
}

function destinationOf(hotel) {
  const loc = hotel.details?.location;
  return loc?.region ?? loc?.resort ?? loc?.country ?? "";
}

/**
 * Serializes the aggregated/unified search result into Resfinity's real
 * Hotel Api (Xml) shopping-response shape (response > transaction >
 * segment[] > hotel@attrs, date@attrs, tags/tag, rates > rate[]) — this is
 * the "final wire format" stage of the Data Flow pipeline, so it uses
 * Resfinity's actual schema rather than a generic JSON->XML dump, even
 * though villas/hotels are coming from multiple connectors.
 */
export function buildResfinityUnifiedXml(result) {
  const aggregated = result.pipeline.aggregated;
  // checkIn/checkOut aren't carried on the unified envelope itself — pull
  // them from whichever connector's canonical output responded.
  const sample = result.pipeline.connectors.find((c) => c.canonical?.checkIn)?.canonical;
  const checkIn = sample?.checkIn ?? "";
  const checkOut = sample?.checkOut ?? "";
  const guests = sample?.guests ?? "";

  const segments = aggregated.hotels
    .map((hotel) => {
      const rates = hotel.rooms
        .map(
          (room, i) => `        <rate num="${i + 1}">
          <name>${escapeXmlAttr(room.roomType)}</name>
          <room type="${escapeXmlAttr(room.roomType)}"/>
          <meal type="${mealTypeFromBoard(room.board)}"/>
          <occupancy>
            <pax type="ADT" count="${escapeXmlAttr(guests)}"/>
          </occupancy>
          <price currency="${escapeXmlAttr(room.currency)}">${room.price.toFixed(2)}</price>
          <availability>${room.availability}</availability>
        </rate>`
        )
        .join("\n");

      return `    <segment>
      <hotel name="${escapeXmlAttr(hotel.name)}" cat="${escapeXmlAttr(hotel.categories?.[0] ?? "")}" mh="${escapeXmlAttr(hotel.id)}"/>
      <date from="${escapeXmlAttr(checkIn)}" to="${escapeXmlAttr(checkOut)}"/>
      <tags>
        <tag>${escapeXmlAttr(destinationOf(hotel))}</tag>
      </tags>
      <rates>
${rates}
      </rates>
    </segment>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<response contract="test.api.resfinity-poc" agency="100000" id="UNIFIED-${Date.now()}">
  <transaction name="hotels" status="${result.status === "Success" ? "OK" : "ERR"}">
${segments}
  </transaction>
</response>
`;
}
