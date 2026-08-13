import { Router } from "express";
import { listResponses, getResponse, updateConverted } from "../archive/connectorArchive.js";
import { erinToResfinityXml } from "../archive/erinToResfinityXml.js";
import { ttsToResfinityXml } from "../archive/ttsToResfinityXml.js";

const router = Router();

// One converter per archiving-enabled connector — add an entry here (plus the
// converter file itself) when a new connector needs the same archive/convert
// feature; nothing else in this router changes.
const CONVERTERS = { erin: erinToResfinityXml, tts: ttsToResfinityXml };

router.get("/:connectorId/archive", async (req, res) => {
  const records = await listResponses(req.params.connectorId);
  // List view omits the full raw payload to keep the response light.
  res.json(records.map(({ rawResponse, convertedXml, ...rest }) => rest));
});

router.get("/:connectorId/archive/:id", async (req, res) => {
  const record = await getResponse(req.params.id);
  if (!record) return res.status(404).json({ message: "Not found" });
  res.json(record);
});

router.post("/:connectorId/archive/:id/convert", async (req, res) => {
  const converter = CONVERTERS[req.params.connectorId];
  if (!converter) {
    return res.status(400).json({ message: `No XML converter registered for connector "${req.params.connectorId}"` });
  }
  const record = await getResponse(req.params.id);
  if (!record) return res.status(404).json({ message: "Not found" });
  const xml = converter(record.rawResponse, record.requestParams);
  const updated = await updateConverted(req.params.id, xml);
  res.json(updated);
});

// Stub: actually pushing to Resfinity's push API is explicitly LATER.
router.post("/:connectorId/archive/:id/push", (req, res) => {
  res.status(501).json({
    message: `Pushing ${req.params.connectorId}-derived data to Resfinity is not implemented yet — placeholder for a future push-API integration.`,
  });
});

export default router;
