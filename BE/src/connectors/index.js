import { listEnabledConnectors } from "./factory.js";
import { logCall } from "../logs/logger.js";

/**
 * Connector Orchestrator: asks the factory for every enabled connector instance
 * and runs them in parallel, only ever talking to the factory — never to a
 * specific connector definition directly.
 */
export async function runSearch(params) {
  const connectors = await listEnabledConnectors();

  console.log(`[search] running ${connectors.length} enabled connector(s): ${connectors.map((c) => c.id).join(", ") || "(none)"}`, params);

  const settled = await Promise.allSettled(
    connectors.map(async (connector) => {
      const start = Date.now();
      console.log(`[search] → ${connector.id} (${connector.type}) fetching...`);
      try {
        const raw = await connector.fetch(params);
        const canonical = connector.transform(raw, params);
        const ms = Date.now() - start;
        console.log(`[search] ✓ ${connector.id} responded in ${ms}ms — ${canonical.hotels.length} hotel(s) after transform`);
        console.log(`[search]   ${connector.id} raw response:`, JSON.stringify(raw));
        console.log(`[search]   ${connector.id} canonical hotels:`, JSON.stringify(canonical.hotels));
        await logCall({
          connectorId: connector.id,
          operation: "search",
          status: "success",
          ms,
        });
        return { connectorId: connector.id, label: connector.label, format: connector.format, raw, canonical };
      } catch (error) {
        const ms = Date.now() - start;
        console.error(`[search] ✗ ${connector.id} failed after ${ms}ms:`, error.message);
        await logCall({
          connectorId: connector.id,
          operation: "search",
          status: "error",
          ms,
          message: error.message,
        });
        throw error;
      }
    })
  );

  const results = settled.filter((s) => s.status === "fulfilled").map((s) => s.value);
  const errors = settled
    .map((s, i) => ({ s, connectorId: connectors[i]?.id }))
    .filter(({ s }) => s.status === "rejected")
    .map(({ s, connectorId }) => ({ connectorId, message: s.reason?.message }));

  return { results, errors };
}
