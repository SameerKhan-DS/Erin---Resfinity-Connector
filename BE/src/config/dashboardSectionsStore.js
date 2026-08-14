import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sectionsFile = path.join(__dirname, "dashboard-sections.json");

export async function listSections() {
  return JSON.parse(await readFile(sectionsFile, "utf-8"));
}

export async function setVisible(id, visible) {
  const sections = await listSections();
  const entry = sections.find((s) => s.id === id);
  if (!entry) throw new Error(`No dashboard section with id "${id}"`);
  entry.visible = visible;
  await writeFile(sectionsFile, JSON.stringify(sections, null, 2));
  return sections;
}
