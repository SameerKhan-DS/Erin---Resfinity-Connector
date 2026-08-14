import { Router } from "express";
import { listErinDestinations } from "../connectors/erinLocations.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const destinations = await listErinDestinations();
    res.json({ destinations });
  } catch (err) {
    // A dropdown that fails to populate shouldn't take the whole page down —
    // report the error but return an empty (still valid) list.
    res.json({ destinations: [], error: err.message });
  }
});

export default router;
