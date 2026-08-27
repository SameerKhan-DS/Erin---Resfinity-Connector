import { prisma } from "./db.js";

// Connector types/roles this build actually has real working code for
// (erin.js's fetch functions; the canonical/resfinity format adapters).
// Seeded explicitly at server startup so the Configuration panel always
// shows a complete, correct picture — not just whatever happened to already
// get lazily upserted by something having been triggered once before.
const KNOWN_CONNECTORS = [
  { type: "erin", role: "SOURCE", label: "ERIN" },
  { type: "canonical", role: "CONSUMER", label: "Canonical (default projection format)" },
  { type: "resfinity", role: "CONSUMER", label: "Resfinity (XML format adapter)" },
];

export async function seedKnownConnectors() {
  for (const { type, role, label } of KNOWN_CONNECTORS) {
    await prisma.connectorConfig.upsert({
      where: { type_role: { type, role } },
      create: { type, role, label, enabled: true },
      // `label` is re-synced on every boot (previously `update: {}`, which
      // meant an outdated label — e.g. a stale "ERIN (stub)" left over from
      // before real ERIN integration existed — was never corrected once
      // written). `enabled` is deliberately left out of `update` — that's
      // admin-controlled state (toggled in the Connectors tab), not
      // build-time config, and shouldn't get silently reset on restart.
      update: { label },
    });
  }
}
