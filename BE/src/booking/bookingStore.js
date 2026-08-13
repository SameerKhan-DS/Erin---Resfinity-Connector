import { Low } from "lowdb";
import { JSONFile } from "lowdb/node";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbFile = path.join(__dirname, "../../data/bookings.json");

const db = new Low(new JSONFile(dbFile), { bookings: [] });

// See connectorArchive.js — `db.data` is truthy immediately after construction, so
// load state has to be tracked explicitly rather than checking `!db.data`.
let loaded = false;

async function ensureLoaded() {
  if (!loaded) {
    await db.read();
    db.data ||= { bookings: [] };
    loaded = true;
  }
}

function generateBookingId() {
  const digits = Math.floor(100000 + Math.random() * 900000);
  return `DUMMY${digits}`;
}

/** Dummy Booking Service — steps 8-10 in the architecture diagram. */
export async function createBooking({ hotelId, roomId, checkIn, checkOut, guests, guestInfo }) {
  await ensureLoaded();
  const booking = {
    bookingId: generateBookingId(),
    status: "Confirmed",
    hotelId,
    roomId,
    checkIn,
    checkOut,
    guests,
    guestInfo,
    createdAt: new Date().toISOString(),
  };
  db.data.bookings.unshift(booking);
  await db.write();
  return booking;
}

export async function getBookingStatus(bookingId) {
  await ensureLoaded();
  return db.data.bookings.find((b) => b.bookingId === bookingId) ?? null;
}

export async function cancelBooking(bookingId) {
  await ensureLoaded();
  const booking = db.data.bookings.find((b) => b.bookingId === bookingId);
  if (!booking) return null;
  booking.status = "Cancelled";
  booking.cancelledAt = new Date().toISOString();
  await db.write();
  return booking;
}

export async function listBookings() {
  await ensureLoaded();
  return db.data.bookings;
}
