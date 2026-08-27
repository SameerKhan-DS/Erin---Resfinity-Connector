const BASE = "/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(body?.message ?? `Request failed: ${res.status}`);
  }
  return body;
}

// `request()` always parses JSON — that breaks for the consumer projection
// endpoint's `?format=resfinity`, which returns XML on success (its error
// responses are still JSON, though, so this checks content-type rather than
// assuming one or the other).
async function requestRaw(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, options);
  const contentType = res.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const body = isJson ? await res.json().catch(() => null) : await res.text();
  if (!res.ok) {
    throw new Error((isJson && body?.message) || `Request failed: ${res.status}`);
  }
  return { contentType, body };
}

function toQueryString(params = {}) {
  const usp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") usp.set(key, value);
  });
  const qs = usp.toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  search: (params) => request("/search", { method: "POST", body: JSON.stringify(params) }),

  listConnectors: () => request("/admin/connectors"),
  setConnectorEnabled: (id, enabled) =>
    request(`/admin/connectors/${id}`, { method: "PUT", body: JSON.stringify({ enabled }) }),

  listDashboardSections: () => request("/admin/dashboard-sections"),
  setSectionVisible: (id, visible) =>
    request(`/admin/dashboard-sections/${id}`, { method: "PUT", body: JSON.stringify({ visible }) }),

  listErinArchive: () => request("/admin/erin-archive"),
  getErinArchiveRecord: (id) => request(`/admin/erin-archive/${id}`),
  convertErinRecord: (id) => request(`/admin/erin-archive/${id}/convert`, { method: "POST" }),
  pushErinRecord: (id) => request(`/admin/erin-archive/${id}/push`, { method: "POST" }),

  createBooking: (payload) => request("/book", { method: "POST", body: JSON.stringify(payload) }),
  getBookingStatus: (id) => request(`/booking-status/${id}`),
  cancelBooking: (id) => request(`/booking/cancel/${id}`, { method: "POST" }),

  listLogs: () => request("/logs"),

  listLocations: () => request("/locations"),

  // SOL Platform (Phase 6) — all three call the endpoints Phases 3-5 already
  // built and verified over HTTP; nothing new on the backend.
  triggerSolIngestion: (payload) =>
    request("/admin/sol/ingestion/run", { method: "POST", body: JSON.stringify(payload) }),
  listSolRuns: (params) => request(`/admin/sol/runs${toQueryString(params)}`),
  getSolRunByCorrelation: (correlationId) => request(`/admin/sol/correlations/${correlationId}`),
  // /api/consumers/* requires either the internal admin token (trusted
  // internal tooling, bypasses real auth — see BE's consumerAuth.js) or a
  // real Consumer's HTTP Basic Auth credentials. `auth.mode: "consumer"` is
  // the Sandbox path — it exercises the REAL auth a Solmar/Resfinity
  // integration would go through, not the bypass.
  getConsumerProperties: (params, auth = { mode: "internal" }) => {
    const headers =
      auth.mode === "consumer"
        ? { Authorization: `Basic ${btoa(`${auth.clientId}:${auth.clientSecret}`)}` }
        : { "X-Internal-Admin-Token": import.meta.env.VITE_SOL_INTERNAL_ADMIN_TOKEN ?? "" };
    return requestRaw(`/consumers/properties${toQueryString(params)}`, { headers });
  },

  // SOL's own connector registry — separate from listConnectors/
  // setConnectorEnabled above, which manage the old, unrelated system.
  listSolConnectors: (params) => request(`/admin/sol/connectors${toQueryString(params)}`),
  setSolConnectorEnabled: (id, enabled) =>
    request(`/admin/sol/connectors/${id}`, { method: "PATCH", body: JSON.stringify({ enabled }) }),

  // Real admin accounts (Phase 10) — session cookie set/read by the browser
  // automatically (httpOnly, same-origin through Vite's proxy), no token to
  // manage on the client side.
  adminLogin: (email, password) =>
    request("/admin/sol/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  adminLogout: () => request("/admin/sol/auth/logout", { method: "POST" }),
  getCurrentAdmin: () => request("/admin/sol/auth/me"),

  // Real consumer identities (Solmar, Resfinity, ...) — credentials, not
  // just format/source enablement.
  listSolConsumers: () => request("/admin/sol/consumers"),
  createSolConsumer: (payload) =>
    request("/admin/sol/consumers", { method: "POST", body: JSON.stringify(payload) }),
  updateSolConsumer: (id, payload) =>
    request(`/admin/sol/consumers/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  rotateSolConsumerSecret: (id) => request(`/admin/sol/consumers/${id}/rotate-secret`, { method: "POST" }),
};
