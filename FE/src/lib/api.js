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

export const api = {
  search: (params) => request("/search", { method: "POST", body: JSON.stringify(params) }),

  listConnectors: () => request("/admin/connectors"),
  setConnectorEnabled: (id, enabled) =>
    request(`/admin/connectors/${id}`, { method: "PUT", body: JSON.stringify({ enabled }) }),

  listArchive: (connectorId) => request(`/admin/${connectorId}/archive`),
  getArchiveRecord: (connectorId, id) => request(`/admin/${connectorId}/archive/${id}`),
  convertArchiveRecord: (connectorId, id) => request(`/admin/${connectorId}/archive/${id}/convert`, { method: "POST" }),
  pushArchiveRecord: (connectorId, id) => request(`/admin/${connectorId}/archive/${id}/push`, { method: "POST" }),

  createBooking: (payload) => request("/book", { method: "POST", body: JSON.stringify(payload) }),
  getBookingStatus: (id) => request(`/booking-status/${id}`),
  cancelBooking: (id) => request(`/booking/cancel/${id}`, { method: "POST" }),

  listLogs: () => request("/logs"),
};
