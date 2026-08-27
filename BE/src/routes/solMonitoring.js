import { Router } from "express";
import { prisma } from "../sol/db.js";
import { requireAdminAuth } from "../sol/adminAuth.js";

// Read-only endpoints over IngestionRun/AuditLog — the point where this
// stops being "trust the console output" and becomes an actual queryable
// trail. Deliberately separate from solAdmin.js (which triggers runs) —
// triggering and observing are different concerns.
const router = Router();

router.use(requireAdminAuth);

const CONNECTOR_SELECT = { select: { type: true, role: true, label: true } };
// Consumer.clientSecretHash / Admin.passwordHash are deliberately excluded —
// this is a read-only monitoring surface, no reason for a secret hash to
// ever leave the DB through it, masked or not.
const CONSUMER_SELECT = { select: { id: true, name: true } };
const ADMIN_SELECT = { select: { id: true, name: true } };
const RUN_STATUSES = ["RUNNING", "SUCCESS", "PARTIAL_FAILURE", "FAILED"];

router.get("/runs", async (req, res) => {
  const { status, operation, connectorType, consumer, admin, limit = "50", offset = "0" } = req.query;

  if (status && !RUN_STATUSES.includes(status)) {
    return res.status(400).json({ message: `status must be one of: ${RUN_STATUSES.join(", ")}` });
  }
  if (limit !== undefined && (!Number.isInteger(Number(limit)) || Number(limit) < 1)) {
    return res.status(400).json({ message: "limit must be a positive integer" });
  }
  if (offset !== undefined && (!Number.isInteger(Number(offset)) || Number(offset) < 0)) {
    return res.status(400).json({ message: "offset must be a non-negative integer" });
  }

  try {
    // `status` is an enum (exact match is correct — RUNNING/SUCCESS/etc are
    // fixed values selected from a dropdown, not typed freehand). `operation`,
    // `connectorType`, `consumer`, and `admin` are free-typed text — substring
    // + case-insensitive, so "eri" or "proj" or "sol" match while typing, not
    // just the complete exact value. `consumer`/`admin` match by name, not
    // id — an admin scanning this table knows "Solmar" or a colleague's name,
    // not a cuid.
    const where = {
      ...(status ? { status } : {}),
      ...(operation ? { operation: { contains: operation, mode: "insensitive" } } : {}),
      ...(connectorType ? { connector: { type: { contains: connectorType, mode: "insensitive" } } } : {}),
      ...(consumer ? { consumer: { name: { contains: consumer, mode: "insensitive" } } } : {}),
      ...(admin ? { admin: { name: { contains: admin, mode: "insensitive" } } } : {}),
    };

    const take = Math.min(Number(limit) || 50, 200);
    const skip = Number(offset) || 0;

    const [runs, total] = await Promise.all([
      prisma.ingestionRun.findMany({
        where,
        include: { connector: CONNECTOR_SELECT, consumer: CONSUMER_SELECT, admin: ADMIN_SELECT },
        orderBy: { startedAt: "desc" },
        take,
        skip,
      }),
      prisma.ingestionRun.count({ where }),
    ]);

    res.json({ meta: { total, limit: take, offset: skip }, runs });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.get("/runs/:id", async (req, res) => {
  const run = await prisma.ingestionRun.findUnique({
    where: { id: req.params.id },
    include: {
      connector: CONNECTOR_SELECT,
      consumer: CONSUMER_SELECT,
      admin: ADMIN_SELECT,
      auditLogs: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!run) {
    return res.status(404).json({ message: `No run found with id "${req.params.id}"` });
  }
  res.json({ run });
});

// The deliverable route: "given a correlation ID, see every stage it passed
// through" — correlationId is the identifier every ingestion/projection
// response already exposes to the caller, so this is the natural lookup
// key, not just the internal row id.
router.get("/correlations/:correlationId", async (req, res) => {
  const run = await prisma.ingestionRun.findUnique({
    where: { correlationId: req.params.correlationId },
    include: {
      connector: CONNECTOR_SELECT,
      consumer: CONSUMER_SELECT,
      admin: ADMIN_SELECT,
      auditLogs: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!run) {
    return res.status(404).json({ message: `No run found with correlationId "${req.params.correlationId}"` });
  }
  res.json({ run });
});

export default router;
