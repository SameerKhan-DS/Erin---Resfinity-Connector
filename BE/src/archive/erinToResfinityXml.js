import { escapeXml } from "./xmlEscape.js";

/**
 * Converts one archived raw Erin JSON response into Resfinity's XML shape.
 * This is format conversion only — actually pushing the result to Resfinity's
 * push API is explicitly out of scope for now (LATER).
 *
 * Second arg (requestParams) is accepted for signature parity with
 * ttsToResfinityXml (whose raw response has no dates of its own) — Erin's raw
 * response already carries checkInDate/checkOutDate/guests, so it's unused here.
 */
export function erinToResfinityXml(rawErinResponse, _requestParams) {
  const hotelsXml = rawErinResponse.hotels
    .map(
      (hotel) => `    <hotel>
      <code>${escapeXml(hotel.hotelCode)}</code>
      <name>${escapeXml(hotel.name)}</name>
      <rates>
        <rate>
          <room_type>${escapeXml(hotel.roomType)}</room_type>
          <board>${escapeXml(hotel.board)}</board>
          <currency>${escapeXml(hotel.currency)}</currency>
          <net_price>${Number(hotel.netPrice).toFixed(2)}</net_price>
          <availability>${hotel.availability}</availability>
        </rate>
      </rates>
    </hotel>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<ShoppingResponse>
  <checkIn>${escapeXml(rawErinResponse.checkInDate)}</checkIn>
  <checkOut>${escapeXml(rawErinResponse.checkOutDate)}</checkOut>
  <guests>${rawErinResponse.guests}</guests>
  <hotels>
${hotelsXml}
  </hotels>
</ShoppingResponse>
`;
}
