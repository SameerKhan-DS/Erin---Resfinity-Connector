import { XMLParser } from "fast-xml-parser";
import { canonicalHotelId, canonicalHotelCategories } from "./canonicalSchema.js";

const SUPPLIER_NAME = "Resfinity";
const parser = new XMLParser();

/**
 * Two-step transform per the architecture diagram's Transformation Layer:
 * 1. XML -> JSON  2. Normalization & Mapping -> canonical model
 */
export function resfinityTransform(rawXml) {
  const parsed = parser.parse(rawXml);
  const root = parsed.ShoppingResponse;
  const rawHotels = Array.isArray(root.hotels.hotel) ? root.hotels.hotel : [root.hotels.hotel];

  const hotels = rawHotels.map((hotel) => {
    const rates = Array.isArray(hotel.rates.rate) ? hotel.rates.rate : [hotel.rates.rate];
    return {
      id: canonicalHotelId(hotel.name),
      name: hotel.name,
      categories: canonicalHotelCategories(hotel.name),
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
