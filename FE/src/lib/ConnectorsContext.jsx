import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "./api.js";

const ConnectorsContext = createContext(null);

// Sidebar and Configuration both read this one shared state instead of each
// fetching independently, so toggling a connector updates both instantly —
// no polling involved.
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
