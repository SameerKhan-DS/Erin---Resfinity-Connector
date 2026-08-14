import { Router } from "express";
import { listResponses, getResponse, updateConverted } from "../archive/erinArchive.js";
import { erinToResfinityXml } from "../archive/erinToResfinityXml.js";
import { erinTransform } from "../transform/erinTransform.js";

const router = Router();

router.get("/erin-archive", async (req, res) => {
  const records = await listResponses();
  // List view omits the full raw payload to keep the response light, but
  // still reports its size so the table can show how large each record is
  // without shipping the payload itself.
  res.json(
    records.map(({ rawResponse, convertedXml, ...rest }) => ({
      ...rest,
      rawSizeBytes: Buffer.byteLength(JSON.stringify(rawResponse), "utf8"),
      convertedSizeBytes: convertedXml ? Buffer.byteLength(convertedXml, "utf8") : null,
    }))
  );
});

router.get("/erin-archive/:id", async (req, res) => {
  const record = await getResponse(req.params.id);
  if (!record) return res.status(404).json({ message: "Not found" });
  // Computed on read (not stored) so it always reflects the current
  // erinTransform logic, and the transform-explorer view can show the
  // canonical model without duplicating storage.
  const canonical = erinTransform(record.rawResponse, record.requestParams);
  res.json({ ...record, canonical });
});

router.post("/erin-archive/:id/convert", async (req, res) => {
  const record = await getResponse(req.params.id);
  if (!record) return res.status(404).json({ message: "Not found" });
  const xml = erinToResfinityXml(record.rawResponse, record.requestParams);
  const updated = await updateConverted(req.params.id, xml);
  res.json(updated);
});

// Stub: actually pushing to Resfinity's push API is explicitly LATER.
router.post("/erin-archive/:id/push", (req, res) => {
  res.status(501).json({
    message: "Pushing to Resfinity is not implemented yet — placeholder for a future push-API integration.",
  });
});

export default router;
