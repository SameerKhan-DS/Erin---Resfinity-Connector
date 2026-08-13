import { Low } from "lowdb";
import { JSONFile } from "lowdb/node";
import { nanoid } from "nanoid";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbFile = path.join(__dirname, "../../data/logs.json");

const db = new Low(new JSONFile(dbFile), { entries: [] });
const MAX_ENTRIES = 200;

// See connectorArchive.js — `db.data` is truthy immediately after construction, so
// load state has to be tracked explicitly rather than checking `!db.data`.
let loaded = false;

async function ensureLoaded() {
  if (!loaded) {
    await db.read();
    db.data ||= { entries: [] };
    loaded = true;
  }
}

/** @param {{ connectorId: string, operation: string, status: 'success'|'error', ms: number, message?: string }} entry */
export async function logCall(entry) {
  await ensureLoaded();
  db.data.entries.unshift({ id: nanoid(8), timestamp: new Date().toISOString(), ...entry });
  db.data.entries.length = Math.min(db.data.entries.length, MAX_ENTRIES);
  await db.write();
}

export async function listLogs() {
  await ensureLoaded();
  return db.data.entries;
}
