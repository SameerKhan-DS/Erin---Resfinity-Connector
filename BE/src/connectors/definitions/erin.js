import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { erinTransform } from "../../transform/erinTransform.js";
import { saveRawResponse } from "../../archive/connectorArchive.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mockFile = path.join(__dirname, "../../mock/erin.json");

/**
 * Erin connector type: JSON provider. In this POC "fetching" means reading a
 * local mock file (simulating an HTTP call to Erin), but the shape of fetch()
 * is exactly what a real HTTP call would return, so swapping in a real request
 * later only touches this one function.
 */
export const erinConnectorType = {
  type: "erin",
  format: "json",

  async fetch(params) {
    const raw = JSON.parse(await readFile(mockFile, "utf-8"));

    // Point 4: archive every raw Erin response, unconditionally.
    await saveRawResponse({ connectorId: "erin", operation: "search", requestParams: params, rawResponse: raw });

    return raw;
  },

  transform: erinTransform,
};
