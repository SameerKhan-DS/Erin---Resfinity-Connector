import { Router } from "express";
import { prisma } from "../sol/db.js";
import { requireAdminAuth } from "../sol/adminAuth.js";

// SOL's own connector registry (ConnectorConfig) — separate from the old
// /api/admin/connectors (connectors.json-backed, controls the unrelated old
// live-search flow). This is what actually gates SOL ingestion (enforced in
// ingestionPipeline.js since Phase 3) and identifies projection formats.
const router = Router();
const PARTY_ROLES = ["SOURCE", "CONSUMER"];

router.use(requireAdminAuth);

router.get("/connectors", async (req, res) => {
  const { role } = req.query;
  if (role && !PARTY_ROLES.includes(role)) {
    return res.status(400).json({ message: `role must be one of: ${PARTY_ROLES.join(", ")}` });
  }
  const connectors = await prisma.connectorConfig.findMany({
    where: role ? { role } : {},
    orderBy: [{ role: "asc" }, { type: "asc" }],
  });
  res.json({ connectors });
});

router.patch("/connectors/:id", async (req, res) => {
  const { enabled } = req.body ?? {};
  if (typeof enabled !== "boolean") {
    return res.status(400).json({ message: "enabled must be a boolean" });
  }
  try {
    const connector = await prisma.connectorConfig.update({
      where: { id: req.params.id },
      data: { enabled },
    });
    res.json({ connector });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ message: `No connector found with id "${req.params.id}"` });
    }
    console.error(err);
    res.status(500).json({ message: "Failed to update connector" });
  }
});

export default router;
