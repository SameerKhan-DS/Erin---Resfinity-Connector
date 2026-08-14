import { Router } from "express";
import { createBooking, getBookingStatus, cancelBooking } from "../booking/bookingStore.js";

const router = Router();

router.post("/book", async (req, res) => {
  const booking = await createBooking(req.body ?? {});
  res.json(booking);
});

router.get("/booking-status/:id", async (req, res) => {
  const booking = await getBookingStatus(req.params.id);
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  res.json(booking);
});

router.post("/booking/cancel/:id", async (req, res) => {
  const booking = await cancelBooking(req.params.id);
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  res.json(booking);
});

export default router;
