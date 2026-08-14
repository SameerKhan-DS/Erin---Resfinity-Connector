import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "./api.js";

const DashboardSettingsContext = createContext(null);

// Dashboard and Configuration both read this one shared state instead of each
// fetching independently, so toggling a section in Configuration updates the
// Dashboard instantly — no polling involved.
export function DashboardSettingsProvider({ children }) {
  const [sections, setSections] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(() => {
    return api
      .listDashboardSections()
      .then((list) => {
        setSections(list);
        setLoaded(true);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function setVisible(id, visible) {
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, visible } : s)));
    try {
      await api.setSectionVisible(id, visible);
    } finally {
      refresh();
    }
  }

  // Before the initial fetch resolves, treat every section as visible so the
  // Dashboard doesn't flash empty while settings are still loading.
  function isVisible(id) {
    if (!loaded) return true;
    const entry = sections.find((s) => s.id === id);
    return entry ? entry.visible : true;
  }

  return (
    <DashboardSettingsContext.Provider value={{ sections, loaded, refresh, setVisible, isVisible }}>
      {children}
    </DashboardSettingsContext.Provider>
  );
}

export function useDashboardSettings() {
  const ctx = useContext(DashboardSettingsContext);
  if (!ctx) throw new Error("useDashboardSettings must be used within a DashboardSettingsProvider");
  return ctx;
}
