import { useState } from "react";
import { useLocation } from "react-router-dom";
import Topbar from "../layout/Topbar.jsx";
import { api } from "../lib/api.js";

const steps = ["Review", "Guest Info", "Confirm", "Complete"];

const defaultDetails = {
  hotelId: "H1001",
  roomId: "Deluxe Room",
  checkIn: "2026-08-20",
  checkOut: "2026-08-22",
  guests: 2,
};

export default function BookingFlow() {
  const { state: prefill } = useLocation();
  const initialDetails = { ...defaultDetails, ...prefill };

  // Coming from a property page means hotel + room are already chosen — skip
  // straight to guest info instead of asking the user to re-enter them.
  const [step, setStep] = useState(prefill?.roomId ? 1 : 0);
  const [details, setDetails] = useState(initialDetails);
  const [guestInfo, setGuestInfo] = useState({ name: "", email: "" });
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleConfirm() {
    setSubmitting(true);
    setError(null);
    try {
      const result = await api.createBooking({ ...details, guestInfo });
      setBooking(result);
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function restart() {
    setStep(0);
    setDetails(defaultDetails);
    setGuestInfo({ name: "", email: "" });
    setBooking(null);
    setError(null);
  }

  return (
    <div>
      <Topbar title="Create Booking" subtitle="Dummy booking flow (Review → Guest Info → Confirm → Complete)" />

      <div className="flex items-center gap-2 mb-6">
        {steps.map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <div
              className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold ${
                i <= step ? "bg-sky-600 text-white" : "bg-slate-200 text-slate-500"
              }`}
            >
              {i + 1}
            </div>
            <span className={`text-sm ${i <= step ? "text-slate-800 font-medium" : "text-slate-400"}`}>{label}</span>
            {i < steps.length - 1 && <div className="w-8 h-px bg-slate-300 mx-1" />}
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 max-w-xl">
        {step === 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold text-slate-800">Select hotel &amp; room</h2>
            {details.hotelName && <p className="text-sm text-slate-500 -mt-2">{details.hotelName}</p>}
            <label className="block text-sm text-slate-600">
              Hotel ID
              <input
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={details.hotelId}
                onChange={(e) => setDetails({ ...details, hotelId: e.target.value })}
              />
            </label>
            <label className="block text-sm text-slate-600">
              Room Type
              <input
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={details.roomId}
                onChange={(e) => setDetails({ ...details, roomId: e.target.value })}
              />
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="text-sm text-slate-600">
                Check-in
                <input
                  type="date"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={details.checkIn}
                  onChange={(e) => setDetails({ ...details, checkIn: e.target.value })}
                />
              </label>
              <label className="text-sm text-slate-600">
                Check-out
                <input
                  type="date"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={details.checkOut}
                  onChange={(e) => setDetails({ ...details, checkOut: e.target.value })}
                />
              </label>
              <label className="text-sm text-slate-600">
                Guests
                <input
                  type="number"
                  min="1"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={details.guests}
                  onChange={(e) => setDetails({ ...details, guests: Number(e.target.value) })}
                />
              </label>
            </div>
            <button
              className="rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium px-4 py-2"
              onClick={() => setStep(1)}
            >
              Next
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3">
            <h2 className="font-semibold text-slate-800">Guest information</h2>
            <label className="block text-sm text-slate-600">
              Full name
              <input
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={guestInfo.name}
                onChange={(e) => setGuestInfo({ ...guestInfo, name: e.target.value })}
              />
            </label>
            <label className="block text-sm text-slate-600">
              Email
              <input
                type="email"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={guestInfo.email}
                onChange={(e) => setGuestInfo({ ...guestInfo, email: e.target.value })}
              />
            </label>
            <div className="flex gap-2">
              <button className="text-sm text-slate-500 px-4 py-2" onClick={() => setStep(0)}>
                Back
              </button>
              <button
                className="rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium px-4 py-2"
                onClick={() => setStep(2)}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <h2 className="font-semibold text-slate-800">Review &amp; confirm</h2>
            <dl className="text-sm text-slate-600 space-y-1">
              <div className="flex justify-between"><dt>Hotel</dt><dd>{details.hotelName ?? details.hotelId}</dd></div>
              <div className="flex justify-between"><dt>Room</dt><dd>{details.roomId}</dd></div>
              <div className="flex justify-between"><dt>Dates</dt><dd>{details.checkIn} → {details.checkOut}</dd></div>
              <div className="flex justify-between"><dt>Guests</dt><dd>{details.guests}</dd></div>
              <div className="flex justify-between"><dt>Name</dt><dd>{guestInfo.name || "—"}</dd></div>
              <div className="flex justify-between"><dt>Email</dt><dd>{guestInfo.email || "—"}</dd></div>
            </dl>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button className="text-sm text-slate-500 px-4 py-2" onClick={() => setStep(1)}>
                Back
              </button>
              <button
                disabled={submitting}
                className="rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2"
                onClick={handleConfirm}
              >
                {submitting ? "Booking..." : "Confirm Booking"}
              </button>
            </div>
          </div>
        )}

        {step === 3 && booking && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-emerald-600 font-semibold">
              <span className="h-5 w-5 rounded-full bg-emerald-100 flex items-center justify-center text-xs">✓</span>
              Booking Confirmed (Dummy)
            </div>
            <p className="text-sm text-slate-600">Booking ID: <span className="font-mono font-medium">{booking.bookingId}</span></p>
            <button className="rounded-lg border border-slate-300 text-sm font-medium px-4 py-2" onClick={restart}>
              Book another
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
