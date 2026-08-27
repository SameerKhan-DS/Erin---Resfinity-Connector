import { useState } from "react";
import Topbar from "../layout/Topbar.jsx";
import SolIngestionTab from "../components/SolIngestionTab.jsx";
import SolMonitoringTab from "../components/SolMonitoringTab.jsx";
import SolProjectionTab from "../components/SolProjectionTab.jsx";
import { SpinnerIcon } from "../components/icons.jsx";

// Connectors and Consumers moved to their own top-level routes/pages
// (SolConnectors.jsx / SolConsumers.jsx) — promoted out of being tabs here,
// listed directly in the sidebar instead.
const TABS = [
  { id: "ingestion", label: "Ingestion" },
  { id: "monitoring", label: "Monitoring" },
  { id: "projection", label: "Projection" },
];

export default function SolPlatform() {
  const [tab, setTab] = useState("ingestion");
  const [busy, setBusy] = useState({
    ingestion: false,
    monitoring: false,
    projection: false,
  });

  function setTabBusy(id, isBusy) {
    setBusy((prev) => (prev[id] === isBusy ? prev : { ...prev, [id]: isBusy }));
  }

  return (
    <div>
      <Topbar title="SOL Platform" subtitle="Trigger ingestion, monitor runs, and query the projection" />

      <div className="flex gap-1 border-b border-slate-200 mb-6">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.id ? "border-sky-600 text-sky-700" : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {t.label}
            {/* Only shown for a tab you're NOT currently looking at — its own
                loading skeleton already covers the "busy" case while active. */}
            {busy[t.id] && tab !== t.id && (
              <SpinnerIcon width={12} height={12} className="animate-spin text-sky-500" />
            )}
          </button>
        ))}
      </div>

      {/* Kept mounted (never conditionally rendered) and just hidden with CSS
          when inactive — switching tabs must not tear down a tab's in-flight
          request or its result. An unmounted tab's fetch would still finish
          server-side, but its local state (loading/result) would be thrown
          away, so switching back showed a blank form even after success. */}
      <div className={tab === "ingestion" ? "" : "hidden"}>
        <SolIngestionTab onBusyChange={(v) => setTabBusy("ingestion", v)} active={tab === "ingestion"} />
      </div>
      <div className={tab === "monitoring" ? "" : "hidden"}>
        <SolMonitoringTab onBusyChange={(v) => setTabBusy("monitoring", v)} active={tab === "monitoring"} />
      </div>
      <div className={tab === "projection" ? "" : "hidden"}>
        <SolProjectionTab onBusyChange={(v) => setTabBusy("projection", v)} active={tab === "projection"} />
      </div>
    </div>
  );
}
