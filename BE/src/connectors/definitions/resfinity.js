import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resfinityTransform } from "../../transform/resfinityTransform.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mockFile = path.join(__dirname, "../../mock/resfinity.xml");

/**
 * Resfinity connector type: XML provider (confirmed via Resfinity's "Hotel Api
 * (Xml)" docs). Fetching reads a local mock XML file standing in for a real
 * Shopping call.
 */
export const resfinityConnectorType = {
  type: "resfinity",
  format: "xml",

  async fetch() {
    return readFile(mockFile, "utf-8");
  },

  transform: resfinityTransform,
};
