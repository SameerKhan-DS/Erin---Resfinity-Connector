import "./bootstrap.js";
import { getConnectorType, hasConnectorType, listConnectorTypes } from "./registry.js";
import { listConfigs } from "./configStore.js";

function instantiate(config) {
  const def = getConnectorType(config.type);
  return {
    id: config.id,
    type: config.type,
    label: config.label,
    enabled: config.enabled,
    format: def.format,
    fetch: def.fetch,
    transform: def.transform,
  };
}

/**
 * All configured connector instances, for the admin UI. Config entries whose
 * type has no registered definition yet (e.g. Travelgate/Leaderstay, shown
 * disabled in the mockups as future connectors) are returned as unavailable
 * placeholders instead of throwing, since the admin screen needs to display
 * "not implemented" rather than crash.
 */
export async function listAllConnectors() {
  const configs = await listConfigs();
  return configs.map((config) =>
    hasConnectorType(config.type)
      ? instantiate(config)
      : { id: config.id, type: config.type, label: config.label, enabled: false, available: false }
  );
}

/** Only the enabled connector instances with a registered type, for the search orchestrator. */
export async function listEnabledConnectors() {
  const configs = await listConfigs();
  return configs.filter((c) => c.enabled && hasConnectorType(c.type)).map(instantiate);
}

export function listAvailableConnectorTypes() {
  return listConnectorTypes();
}

/** Deferred: removing a connector instance is explicitly a later feature. */
export function removeConnector() {
  throw new Error("removeConnector is not implemented yet — planned for a later iteration");
}
