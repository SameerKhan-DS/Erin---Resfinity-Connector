import { Router } from "express";
import { createBooking, getBookingStatus, cancelBooking } from "../booking/bookingStore.js";
import { requireLegacyEnabled } from "../sol/legacyGate.js";

const router = Router();

// Per-route, not router.use(requireLegacyEnabled) — this router is mounted
// at the bare "/api" (the broadest prefix in this app), so a blanket
// router.use() here would intercept EVERY "/api/*" request, including ones
// meant for totally different routers registered later (found the hard way
// — see legacyGate.js's own comment and plan.md).
router.post("/book", requireLegacyEnabled, async (req, res) => {
  const booking = await createBooking(req.body ?? {});
  res.json(booking);
});

router.get("/booking-status/:id", requireLegacyEnabled, async (req, res) => {
  const booking = await getBookingStatus(req.params.id);
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  res.json(booking);
});

router.post("/booking/cancel/:id", requireLegacyEnabled, async (req, res) => {
  const booking = await cancelBooking(req.params.id);
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  res.json(booking);
});

export default router;
