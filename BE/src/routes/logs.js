import { Router } from "express";
import { listLogs } from "../logs/logger.js";
import { requireLegacyEnabled } from "../sol/legacyGate.js";

const router = Router();

// Per-route, not router.use(requireLegacyEnabled) — same reasoning as the
// other 4 legacy routers (see legacyGate.js's own comment and plan.md):
// requests reach this router by falling through earlier "/api"-prefixed
// mounts (e.g. bookingRouter) first, so a blanket gate anywhere in that
// chain could short-circuit a request meant for this router before it ever
// arrives.
router.get("/", requireLegacyEnabled, async (req, res) => {
  res.json(await listLogs());
});

export default router;
