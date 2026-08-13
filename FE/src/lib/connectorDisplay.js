// Display-only relabeling: the "tts" connector shows to users as "Erin"
// everywhere in this UI (logs, connector status, archive nav, supplier
// badges), while its real id/type/route paths/API calls stay "tts"
// internally — nothing functional changes here, only rendered text.
//
// This intentionally does NOT apply inside the "technical pipeline" debug
// panels on the Dashboard (raw/canonical JSON dumps) — those exist specifically
// to show real backend truth, and relabeling them would make that view
// misleading rather than helpful.
const CONNECTOR_ID_DISPLAY = { tts: "Erin", resfinity: "Resfinity" };
const SUPPLIER_NAME_DISPLAY = { TTS: "Erin" };

/** For a raw connectorId (e.g. from a log entry): "tts" -> "Erin", "resfinity" -> "Resfinity". */
export function displayConnectorId(connectorId) {
  return CONNECTOR_ID_DISPLAY[connectorId] ?? connectorId;
}

/** For a supplier name as it appears in room/hotel data (e.g. "TTS" -> "Erin"). */
export function displaySupplierName(name) {
  return SUPPLIER_NAME_DISPLAY[name] ?? name;
}

/** Relabels a connector object's `label`/`type` for display; `id` is left untouched on purpose. */
export function displayConnector(connector) {
  if (connector.id !== "tts") return connector;
  return { ...connector, label: "Erin Connector", type: "erin" };
}
