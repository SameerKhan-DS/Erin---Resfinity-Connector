import { Router } from "express";
import { prisma } from "../sol/db.js";
import { generateClientId, generateClientSecret, hashSecret } from "../sol/consumerAuth.js";
import "../projection/bootstrap.js"; // side effect: registers format adapters before listFormats() below
import { listFormats } from "../projection/formatRegistry.js";
import { requireAdminAuth } from "../sol/adminAuth.js";

// Admin management of real consumer identities (Solmar, Resfinity, ...) —
// distinct from solConnectors.js, which manages source/format ENABLEMENT,
// not credentials.
const router = Router();

router.use(requireAdminAuth);

function maskConsumer(consumer) {
  const { clientSecretHash, ...safe } = consumer;
  return safe;
}

router.get("/consumers", async (req, res) => {
  const consumers = await prisma.consumer.findMany({ orderBy: { createdAt: "asc" } });
  res.json({ consumers: consumers.map(maskConsumer) });
});

router.post("/consumers", async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const { defaultFormat } = req.body ?? {};

  if (!name) {
    return res.status(400).json({ message: "name is required" });
  }
  if (!listFormats().includes(defaultFormat)) {
    return res.status(400).json({ message: `defaultFormat must be one of: ${listFormats().join(", ")}` });
  }

  // Case-insensitive pre-check — "solmar" and "Solmar" are the same name to
  // a human admin scanning the list, even though the DB constraint below
  // (a backstop for the race-condition case) is case-sensitive.
  const existing = await prisma.consumer.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
  });
  if (existing) {
    return res.status(409).json({ message: `A consumer named "${existing.name}" already exists` });
  }

  const clientId = generateClientId();
  const clientSecret = generateClientSecret();
  const clientSecretHash = await hashSecret(clientSecret);

  try {
    const consumer = await prisma.consumer.create({
      data: { name, clientId, clientSecretHash, defaultFormat, enabled: true },
    });

    // The only response that ever carries the plaintext secret — the FE must
    // show it now, in a one-time reveal, and can never fetch it again after.
    res.status(201).json({ consumer: maskConsumer(consumer), clientSecret });
  } catch (err) {
    if (err.code === "P2002") {
      // The pre-check above closes the common case; this catches the rare
      // concurrent-create race it can't.
      return res.status(409).json({ message: `A consumer named "${name}" already exists` });
    }
    console.error(err);
    res.status(500).json({ message: "Failed to create consumer" });
  }
});

router.patch("/consumers/:id", async (req, res) => {
  const { defaultFormat, enabled } = req.body ?? {};
  const data = {};

  if (defaultFormat !== undefined) {
    if (!listFormats().includes(defaultFormat)) {
      return res.status(400).json({ message: `defaultFormat must be one of: ${listFormats().join(", ")}` });
    }
    data.defaultFormat = defaultFormat;
  }
  if (enabled !== undefined) {
    if (typeof enabled !== "boolean") {
      return res.status(400).json({ message: "enabled must be a boolean" });
    }
    data.enabled = enabled;
  }
  if (Object.keys(data).length === 0) {
    return res.status(400).json({ message: "Provide at least one of: defaultFormat, enabled" });
  }

  try {
    const consumer = await prisma.consumer.update({ where: { id: req.params.id }, data });
    res.json({ consumer: maskConsumer(consumer) });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ message: `No consumer found with id "${req.params.id}"` });
    }
    console.error(err);
    res.status(500).json({ message: "Failed to update consumer" });
  }
});

router.post("/consumers/:id/rotate-secret", async (req, res) => {
  const clientSecret = generateClientSecret();
  const clientSecretHash = await hashSecret(clientSecret);

  try {
    const consumer = await prisma.consumer.update({
      where: { id: req.params.id },
      data: { clientSecretHash },
    });
    // Old secret is invalid the instant this write lands — no grace period.
    res.json({ consumer: maskConsumer(consumer), clientSecret });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ message: `No consumer found with id "${req.params.id}"` });
    }
    console.error(err);
    res.status(500).json({ message: "Failed to rotate secret" });
  }
});

export default router;
