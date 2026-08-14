import { Low } from "lowdb";
import { JSONFile } from "lowdb/node";
import { nanoid } from "nanoid";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Point 4: every raw response fetched from the Erin connector is archived here,
// unconditionally, so it can later be converted to Resfinity's XML format and
// (in a future iteration) pushed upstream via Resfinity's push API.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbFile = path.join(__dirname, "../../data/erin-archive.json");

const db = new Low(new JSONFile(dbFile), { records: [] });

// `db.data` is already truthy right after construction (lowdb seeds it with the
// default value), so checking `!db.data` never actually triggers a disk read.
// Track load state explicitly instead.
let loaded = false;

async function ensureLoaded() {
  if (!loaded) {
    await db.read();
    db.data ||= { records: [] };
    loaded = true;
  }
}

/** @param {{ operation: string, requestParams: object, rawResponse: object }} entry */
export async function saveRawResponse({ operation, requestParams, rawResponse }) {
  await ensureLoaded();
  const record = {
    id: nanoid(10),
    operation,
    requestParams,
    rawResponse,
    convertedXml: null,
    status: "raw", // raw -> converted -> (later) pushed
    createdAt: new Date().toISOString(),
    convertedAt: null,
  };
  db.data.records.unshift(record);
  await db.write();
  return record;
}

export async function listResponses() {
  await ensureLoaded();
  return db.data.records;
}

export async function getResponse(id) {
  await ensureLoaded();
  return db.data.records.find((r) => r.id === id) ?? null;
}

export async function updateConverted(id, convertedXml) {
  await ensureLoaded();
  const record = db.data.records.find((r) => r.id === id);
  if (!record) return null;
  record.convertedXml = convertedXml;
  record.status = "converted";
  record.convertedAt = new Date().toISOString();
  await db.write();
  return record;
}
