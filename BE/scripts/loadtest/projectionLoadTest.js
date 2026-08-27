// p99 read-load test for the Consumer Projection endpoint
// (/api/consumers/properties) — see plan.md for the design rationale.
//
// Deliberately tests through REAL consumer HTTP Basic Auth, not the internal
// admin token bypass, as the primary scenarios: requireConsumerAuth runs
// bcrypt.compare() on every request, which is intentionally CPU-slow (that's
// the whole point of bcrypt) — testing via the token bypass would skip that
// cost and understate real consumer-facing latency. The bypass is included
// as one reference scenario at the end specifically to show that cost by
// comparison, not as "the" number.
//
// Usage (from BE/): npm run sol:loadtest
// Env overrides: LOADTEST_BASE_URL, LOADTEST_CONNECTIONS, LOADTEST_DURATION
import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import autocannon from "autocannon";
import { prisma } from "../../src/sol/db.js";

const BASE_URL = process.env.LOADTEST_BASE_URL ?? "http://localhost:4000";
const ADMIN_TOKEN = process.env.SOL_INTERNAL_ADMIN_TOKEN;
const CONNECTIONS = Number(process.env.LOADTEST_CONNECTIONS ?? 20);
const DURATION = Number(process.env.LOADTEST_DURATION ?? 20);

if (!ADMIN_TOKEN) {
  console.error("SOL_INTERNAL_ADMIN_TOKEN is not set (check BE/.env) — needed to rotate a real consumer secret for this test.");
  process.exit(1);
}

async function adminFetch(path, opts = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...opts,
    headers: { "X-Internal-Admin-Token": ADMIN_TOKEN, "Content-Type": "application/json", ...(opts.headers ?? {}) },
  });
  if (!res.ok) {
    throw new Error(`${opts.method ?? "GET"} ${path} -> ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

// Reuses the same rotate-secret endpoint the Projection tab's Sandbox mode
// uses — the only honest way to get a testable plaintext secret, since
// secrets are never retrievable after their one-time reveal.
async function getRealConsumerAuth() {
  const { consumers } = await adminFetch("/api/admin/sol/consumers");
  const consumer = consumers.find((c) => c.enabled) ?? consumers[0];
  if (!consumer) {
    throw new Error("No consumers registered — create one in the Consumers tab first.");
  }
  const { clientSecret } = await adminFetch(`/api/admin/sol/consumers/${consumer.id}/rotate-secret`, { method: "POST" });
  return {
    name: consumer.name,
    header: `Basic ${Buffer.from(`${consumer.clientId}:${clientSecret}`).toString("base64")}`,
  };
}

// Real filter values sampled from the live DB, not made up — an unrealistic
// filter (e.g. a location that matches nothing) would test a cheap early-out
// in filterByLocation.js instead of a representative request.
async function sampleFilterValues() {
  const [region, pricing] = await Promise.all([
    prisma.location.findFirst({ where: { level: "REGION" } }),
    prisma.pricing.findFirst(),
  ]);
  return {
    location: region?.name ?? null,
    priceDate: pricing ? pricing.date.toISOString().slice(0, 10) : null,
    priceDuration: pricing?.duration ?? null,
  };
}

function buildScenarios({ consumerAuth, filters }) {
  const filteredQuery = new URLSearchParams();
  if (filters.location) filteredQuery.set("location", filters.location);
  if (filters.priceDate) filteredQuery.set("priceDate", filters.priceDate);
  if (filters.priceDuration) filteredQuery.set("priceDuration", String(filters.priceDuration));

  return [
    {
      name: "consumer-auth / no filters / canonical",
      url: `${BASE_URL}/api/consumers/properties`,
      headers: { authorization: consumerAuth.header },
    },
    {
      name: "consumer-auth / no filters / resfinity xml",
      url: `${BASE_URL}/api/consumers/properties?format=resfinity`,
      headers: { authorization: consumerAuth.header },
    },
    {
      name: "consumer-auth / location+priceDate filters",
      url: `${BASE_URL}/api/consumers/properties?${filteredQuery.toString()}`,
      headers: { authorization: consumerAuth.header },
    },
    {
      name: "internal-token bypass / no filters (reference only — skips the bcrypt cost real consumers pay)",
      url: `${BASE_URL}/api/consumers/properties`,
      headers: { "x-internal-admin-token": ADMIN_TOKEN },
    },
  ];
}

function summarize(result) {
  return {
    requests: result.requests.total,
    reqPerSec: result.requests.average,
    errors: result.errors,
    timeouts: result.timeouts,
    non2xx: result.non2xx,
    latencyMs: {
      p50: result.latency.p50,
      p90: result.latency.p90,
      p97_5: result.latency.p97_5,
      p99: result.latency.p99,
      p99_9: result.latency.p99_9,
      max: result.latency.max,
    },
  };
}

async function runScenario(scenario) {
  console.log(`\n--- ${scenario.name} ---`);
  console.log(scenario.url);
  const instance = autocannon({
    url: scenario.url,
    headers: scenario.headers,
    connections: CONNECTIONS,
    duration: DURATION,
  });
  autocannon.track(instance, { renderProgressBar: true });
  const result = await instance;
  return { name: scenario.name, url: scenario.url, ...summarize(result) };
}

async function main() {
  console.log(`Target: ${BASE_URL} — connections=${CONNECTIONS} duration=${DURATION}s`);

  const [consumerAuth, filters] = await Promise.all([getRealConsumerAuth(), sampleFilterValues()]);
  console.log(`Testing as consumer "${consumerAuth.name}" — sample filters: ${JSON.stringify(filters)}`);

  const results = [];
  for (const scenario of buildScenarios({ consumerAuth, filters })) {
    results.push(await runScenario(scenario));
  }

  const outDir = fileURLToPath(new URL("../../loadtest-results/", import.meta.url));
  mkdirSync(outDir, { recursive: true });
  const outFile = `${outDir}run-${Date.now()}.json`;
  writeFileSync(outFile, JSON.stringify({ ranAt: new Date().toISOString(), baseUrl: BASE_URL, connections: CONNECTIONS, duration: DURATION, results }, null, 2));

  console.log("\n=== Summary ===");
  for (const r of results) {
    console.log(
      `${r.name}\n  p50=${r.latencyMs.p50}ms  p99=${r.latencyMs.p99}ms  p99.9=${r.latencyMs.p99_9}ms  req/s=${r.reqPerSec}  non2xx=${r.non2xx}  errors=${r.errors}`
    );
  }
  console.log(`\nSaved: ${outFile}`);

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
