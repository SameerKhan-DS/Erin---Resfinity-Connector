// Registry of output FORMATS a consumer can request from the projection
// endpoint — the output-side mirror of connectors/registry.js (which
// registers source connector TYPES). Adding a new consumer format later
// (e.g. a Snowflake-friendly flattened CSV shape) means one new file here
// + one registerFormat() call in bootstrap.js; the projection route never
// hardcodes which formats exist.

const formats = new Map();

export function registerFormat(definition) {
  const { format, contentType, serialize } = definition;
  if (!format || !contentType || typeof serialize !== "function") {
    throw new Error(`Invalid format definition: ${JSON.stringify(definition)}`);
  }
  formats.set(format, definition);
}

export function getFormat(format) {
  const def = formats.get(format);
  if (!def) {
    throw new Error(`No format registered for "${format}"`);
  }
  return def;
}

export function hasFormat(format) {
  return formats.has(format);
}

export function listFormats() {
  return Array.from(formats.keys());
}
