import { XMLParser } from "fast-xml-parser";
import { canonicalHotelId, canonicalHotelCategories } from "./canonicalSchema.js";

const SUPPLIER_NAME = "Resfinity";
const parser = new XMLParser();

function matchesLocation(destination, location) {
  if (!location) return true;
  if (!destination) return false;
  return destination.trim().toLowerCase() === location.trim().toLowerCase();
}

/**
 * Two-step transform per the architecture diagram's Transformation Layer:
 * 1. XML -> JSON  2. Normalization & Mapping -> canonical model
 *
 * Resfinity's mock hotels each carry a fixed <destination> matching a real
 * Erin region name (Corfu / Costa Del Sol / Algarve), so selecting one of
 * those in the location dropdown returns matching results from both
 * connectors — same post-fetch filtering approach as erinTransform.js.
 */
export function resfinityTransform(rawXml, params = {}) {
  const parsed = parser.parse(rawXml);
  const root = parsed.ShoppingResponse;
  const rawHotels = Array.isArray(root.hotels.hotel) ? root.hotels.hotel : [root.hotels.hotel];

  const hotels = rawHotels
    .filter((hotel) => matchesLocation(hotel.destination, params.location))
    .map((hotel) => {
      const rates = Array.isArray(hotel.rates.rate) ? hotel.rates.rate : [hotel.rates.rate];
      return {
        id: canonicalHotelId(hotel.name),
        name: hotel.name,
        categories: canonicalHotelCategories(hotel.name),
        details: hotel.destination ? { location: { region: hotel.destination } } : undefined,
        rooms: rates.map((rate) => ({
          roomType: rate.room_type,
          board: rate.board,
          currency: rate.currency,
          price: rate.net_price,
          availability: rate.availability,
          suppliers: [{ name: SUPPLIER_NAME, price: rate.net_price }],
        })),
      };
    });

  return {
    checkIn: root.checkIn,
    checkOut: root.checkOut,
    guests: root.guests,
    hotels,
  };
}
