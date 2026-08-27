import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "./api.js";

const ConnectorsContext = createContext(null);

// Sidebar and the legacy Configuration page (AdminConnectors.jsx, now at
// /legacy/admin/connectors) both read this one shared state instead of each
// fetching independently, so toggling a connector updates both instantly —
// no polling involved. This is the OLD connectors.json system, still
// genuinely owned by AdminConnectors.jsx — do not repoint this at SOL's own
// connector registry; the Sidebar's SOL-connector widget fetches that
// separately (see Sidebar.jsx), precisely because these are two different
// systems, not one shared concept.
export function ConnectorsProvider({ children }) {
  const [connectors, setConnectors] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(() => {
    return api
      .listConnectors()
      .then((list) => {
        setConnectors(list);
        setLoaded(true);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function setEnabled(id, enabled) {
    setConnectors((prev) => prev.map((c) => (c.id === id ? { ...c, enabled } : c)));
    try {
      await api.setConnectorEnabled(id, enabled);
    } finally {
      refresh();
    }
  }

  return (
    <ConnectorsContext.Provider value={{ connectors, loaded, refresh, setEnabled }}>
      {children}
    </ConnectorsContext.Provider>
  );
}

export function useConnectors() {
  const ctx = useContext(ConnectorsContext);
  if (!ctx) throw new Error("useConnectors must be used within a ConnectorsProvider");
  return ctx;
}
