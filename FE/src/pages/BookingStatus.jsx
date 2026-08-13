import { useState } from "react";
import Topbar from "../layout/Topbar.jsx";
import { api } from "../lib/api.js";

export default function BookingStatus() {
  const [bookingId, setBookingId] = useState("");
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function lookup(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setBooking(null);
    try {
      setBooking(await api.getBookingStatus(bookingId.trim()));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function cancel() {
    try {
      setBooking(await api.cancelBooking(bookingId.trim()));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <Topbar title="Booking Status" subtitle="Look up a dummy booking, or cancel it" />

      <form onSubmit={lookup} className="rounded-xl border border-slate-200 bg-white p-5 mb-6 max-w-lg flex gap-3">
        <input
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
          placeholder="DUMMY123456"
          value={bookingId}
          onChange={(e) => setBookingId(e.target.value)}
        />
        <button
          disabled={loading || !bookingId.trim()}
          className="rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2"
        >
          {loading ? "Looking up..." : "Look up"}
        </button>
      </form>

      {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

      {booking && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 max-w-lg space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono font-medium">{booking.bookingId}</span>
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                booking.status === "Cancelled"
                  ? "bg-red-100 text-red-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {booking.status}
            </span>
          </div>
          <dl className="text-sm text-slate-600 space-y-1">
            <div className="flex justify-between"><dt>Hotel</dt><dd>{booking.hotelId}</dd></div>
            <div className="flex justify-between"><dt>Room</dt><dd>{booking.roomId}</dd></div>
            <div className="flex justify-between"><dt>Dates</dt><dd>{booking.checkIn} → {booking.checkOut}</dd></div>
            <div className="flex justify-between"><dt>Guest</dt><dd>{booking.guestInfo?.name ?? "—"}</dd></div>
          </dl>
          {booking.status !== "Cancelled" && (
            <button
              className="rounded-lg border border-red-300 text-red-600 text-sm font-medium px-4 py-2"
              onClick={cancel}
            >
              Cancel Booking
            </button>
          )}
        </div>
      )}
    </div>
  );
}
