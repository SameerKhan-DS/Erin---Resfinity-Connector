import { Router } from "express";
import { runErinOperation } from "../sol/erinOperations.js";
import { requireAdminAuth } from "../sol/adminAuth.js";

// Deliberately mounted separately from the legacy /api/admin/* routes
// (connectors.json-backed) rather than merged into them — these two
// connector-enablement systems are not unified yet (see plan.md), and
// keeping the routes apart keeps that honest instead of implying they're
// already one system.
const router = Router();

router.use(requireAdminAuth);

router.post("/ingestion/run", async (req, res) => {
  const { connectorType, operation, params } = req.body ?? {};

  if (connectorType !== "erin") {
    return res.status(400).json({ message: `Unsupported connectorType "${connectorType}" — only "erin" is wired up` });
  }

  try {
    const { run } = await runErinOperation({ operation, params, adminId: req.admin.id });
    res.json({ run });
  } catch (err) {
    const isUpstreamFailure = err.message?.startsWith("Erin connector:");
    res.status(isUpstreamFailure ? 502 : 400).json({ message: err.message });
  }
});

export default router;
