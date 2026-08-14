// Registry of connector TYPES. A "type" is the reusable definition (how to talk
// to a supplier + how to normalize its response) — see connectors/definitions/*.
// Adding a brand-new supplier later means writing one definition file and calling
// registerConnectorType() with it in bootstrap.js; nothing else in the pipeline
// (factory, orchestrator, routes) has to change.

const types = new Map();

export function registerConnectorType(definition) {
  const { type, format, fetch, transform } = definition;
  if (!type || !format || typeof fetch !== "function" || typeof transform !== "function") {
    throw new Error(`Invalid connector type definition: ${JSON.stringify(definition)}`);
  }
  types.set(type, definition);
}

export function getConnectorType(type) {
  const def = types.get(type);
  if (!def) {
    throw new Error(`No connector type registered for "${type}"`);
  }
  return def;
}

export function hasConnectorType(type) {
  return types.has(type);
}

export function listConnectorTypes() {
  return Array.from(types.values()).map(({ type, format }) => ({ type, format }));
}
