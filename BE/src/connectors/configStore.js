import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configFile = path.join(__dirname, "../config/connectors.json");

export async function listConfigs() {
  return JSON.parse(await readFile(configFile, "utf-8"));
}

export async function setEnabled(id, enabled) {
  const configs = await listConfigs();
  const entry = configs.find((c) => c.id === id);
  if (!entry) throw new Error(`No connector config with id "${id}"`);
  entry.enabled = enabled;
  await writeFile(configFile, JSON.stringify(configs, null, 2));
  return configs;
}
