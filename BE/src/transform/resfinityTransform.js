import { XMLParser } from "fast-xml-parser";
import { canonicalHotelId, canonicalHotelCategories } from "./canonicalSchema.js";

const SUPPLIER_NAME = "Resfinity";
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });

// Best-effort mapping — Resfinity's real meal-type code table wasn't part of
// what we could access from the docs, so this uses the common hotel-XML
// convention (RO/HB/FB/AI) rather than a verified Resfinity table.
const MEAL_TYPE_TO_BOARD = {
  RO: "Room Only",
  BB: "Bed & Breakfast",
  HB: "Half Board",
  FB: "Full Board",
  AI: "All Inclusive",
  SC: "Self-Catering",
};

function boardFromMealType(type) {
  return MEAL_TYPE_TO_BOARD[type] ?? type ?? "Room Only";
}

function matchesLocation(segment, location) {
  if (!location) return true;
  const tags = segment.tags?.tag;
  const tagList = Array.isArray(tags) ? tags : [tags];
  const needle = location.trim().toLowerCase();
  return tagList.some((tag) => tag && String(tag).trim().toLowerCase() === needle);
}

// A leaf element that has both an attribute and text content (e.g.
// <price currency="EUR">118.00</price>) parses to { "@_currency": "EUR",
// "#text": 118 } with fast-xml-parser — this pulls the text value back out.
function textValue(node) {
  return typeof node === "object" && node !== null ? node["#text"] : node;
}

/**
 * Parses Resfinity's real Hotel Api (Xml) shopping response shape:
 * response > transaction > segment[] > hotel@attrs, date@attrs, tags/tag,
 * rates > rate[] > name, room@attrs, meal@attrs, occupancy/pax@attrs,
 * price, availability — then normalizes into the shared canonical model.
 *
 * Location filtering mirrors erinTransform.js's approach: matched against
 * each segment's <tags><tag> (used here as the destination), since (like
 * Erin) there's no confirmed server-side location filter for this mock to
 * emulate — filtering happens after "fetching".
 */
export function resfinityTransform(rawXml, params = {}) {
  const parsed = parser.parse(rawXml);
  const transaction = parsed.response.transaction;
  const segments = Array.isArray(transaction.segment) ? transaction.segment : [transaction.segment];

  const hotels = segments
    .filter((segment) => matchesLocation(segment, params.location))
    .map((segment) => {
      const hotelAttrs = segment.hotel;
      const name = hotelAttrs["@_name"];
      const category = Number(hotelAttrs["@_cat"]) || undefined;
      const destination = segment.tags?.tag;

      const rawRates = Array.isArray(segment.rates.rate) ? segment.rates.rate : [segment.rates.rate];
      const rooms = rawRates.map((rate) => {
        const price = textValue(rate.price);
        return {
          roomType: rate.name,
          board: boardFromMealType(rate.meal?.["@_type"]),
          currency: rate.price?.["@_currency"] ?? "EUR",
          price,
          availability: rate.availability,
          suppliers: [{ name: SUPPLIER_NAME, price }],
        };
      });

      return {
        id: canonicalHotelId(name),
        name,
        categories: category ? [category] : canonicalHotelCategories(name),
        details: destination ? { location: { region: destination } } : undefined,
        rooms,
      };
    });

  return {
    checkIn: segments[0]?.date?.["@_from"],
    checkOut: segments[0]?.date?.["@_to"],
    guests: params.guests,
    hotels,
  };
}
