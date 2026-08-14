import { Router } from "express";
import { listAllConnectors, listAvailableConnectorTypes, removeConnector } from "../connectors/factory.js";
import { setEnabled } from "../connectors/configStore.js";
import { listSections, setVisible } from "../config/dashboardSectionsStore.js";

const router = Router();

router.get("/connectors", async (req, res) => {
  res.json(await listAllConnectors());
});

router.put("/connectors/:id", async (req, res) => {
  try {
    const configs = await setEnabled(req.params.id, Boolean(req.body.enabled));
    res.json(configs);
  } catch (err) {
    res.status(404).json({ message: err.message });
  }
});

router.get("/connector-types", (req, res) => {
  res.json(listAvailableConnectorTypes());
});

// Deferred per plan — adding/removing connector instances at runtime is a later feature.
router.delete("/connectors/:id", (req, res) => {
  try {
    removeConnector(req.params.id);
  } catch (err) {
    res.status(501).json({ message: err.message });
  }
});

router.get("/dashboard-sections", async (req, res) => {
  res.json(await listSections());
});

router.put("/dashboard-sections/:id", async (req, res) => {
  try {
    const sections = await setVisible(req.params.id, Boolean(req.body.visible));
    res.json(sections);
  } catch (err) {
    res.status(404).json({ message: err.message });
  }
});

export default router;
