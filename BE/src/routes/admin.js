import { Router } from "express";
import { listAllConnectors, listAvailableConnectorTypes, removeConnector } from "../connectors/factory.js";
import { setEnabled } from "../connectors/configStore.js";
import { listSections, setVisible } from "../config/dashboardSectionsStore.js";
import { requireLegacyEnabled } from "../sol/legacyGate.js";

const router = Router();

// Per-route, not router.use(requireLegacyEnabled) — this router is mounted
// at "/api/admin", which is also a PREFIX of "/api/admin/sol/*" (SOL's own
// admin routes). A blanket router.use() here would 404 those too when
// legacy is disabled (found the hard way — see legacyGate.js's own comment
// and plan.md).
router.get("/connectors", requireLegacyEnabled, async (req, res) => {
  res.json(await listAllConnectors());
});

router.put("/connectors/:id", requireLegacyEnabled, async (req, res) => {
  try {
    const configs = await setEnabled(req.params.id, Boolean(req.body.enabled));
    res.json(configs);
  } catch (err) {
    res.status(404).json({ message: err.message });
  }
});

router.get("/connector-types", requireLegacyEnabled, (req, res) => {
  res.json(listAvailableConnectorTypes());
});

// Deferred per plan — adding/removing connector instances at runtime is a later feature.
router.delete("/connectors/:id", requireLegacyEnabled, (req, res) => {
  try {
    removeConnector(req.params.id);
  } catch (err) {
    res.status(501).json({ message: err.message });
  }
});

router.get("/dashboard-sections", requireLegacyEnabled, async (req, res) => {
  res.json(await listSections());
});

router.put("/dashboard-sections/:id", requireLegacyEnabled, async (req, res) => {
  try {
    const sections = await setVisible(req.params.id, Boolean(req.body.visible));
    res.json(sections);
  } catch (err) {
    res.status(404).json({ message: err.message });
  }
});

export default router;
