import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "./api.js";
import { displayConnector } from "./connectorDisplay.js";

const ConnectorsContext = createContext(null);

// Connectors shown in the UI (Sidebar status list + Configuration page).
// Erin/Travelgate/Leaderstay stay fully registered and functional on the
// backend (their archive/search behavior is untouched) — this only controls
// what's visible here on the React side.
const VISIBLE_CONNECTOR_IDS = new Set(["tts", "resfinity"]);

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
        setConnectors(list.filter((c) => VISIBLE_CONNECTOR_IDS.has(c.id)).map(displayConnector));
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
