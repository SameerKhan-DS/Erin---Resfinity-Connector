import Topbar from "../layout/Topbar.jsx";
import Toggle from "../components/Toggle.jsx";
import { useConnectors } from "../lib/ConnectorsContext.jsx";
import { useDashboardSettings } from "../lib/DashboardSettingsContext.jsx";

export default function AdminConnectors() {
  const { connectors, setEnabled } = useConnectors();
  const { sections, setVisible } = useDashboardSettings();

  return (
    <div>
      <Topbar title="Connector Manager" subtitle="Enable or disable supplier connectors used by search" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl">
        {connectors.map((c) => {
          const unavailable = c.available === false;
          return (
            <div
              key={c.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-800">{c.label}</p>
                  <span className="inline-block mt-1 text-[11px] font-mono font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                    {c.type}
                  </span>
                </div>

                {unavailable ? (
                  <span className="text-xs font-medium text-slate-400 whitespace-nowrap">Not implemented</span>
                ) : (
                  <Toggle checked={c.enabled} onChange={(enabled) => setEnabled(c.id, enabled)} />
                )}
              </div>

              <p className="text-xs text-slate-400 mt-3">
                {unavailable
                  ? "No connector type registered yet"
                  : c.enabled
                  ? "Included in every search"
                  : "Excluded from search"}
              </p>
            </div>
          );
        })}

        {connectors.length === 0 && (
          <p className="text-sm text-slate-400 col-span-2">No connectors configured.</p>
        )}
      </div>

      <p className="text-xs text-slate-400 mt-6 max-w-2xl">
        This setting is saved in the Node.js backend (config/connectors.json). Status shown here and in the
        sidebar is shared live across the app, no polling — toggling here updates both instantly. Travelgate
        and Leaderstay are placeholders for future connector types — adding one is a new connector definition +
        config entry, no orchestrator changes required.
      </p>

      <h2 className="font-semibold text-slate-800 mt-10 mb-1">Dashboard Sections</h2>
      <p className="text-sm text-slate-500 mb-4">Control which sections are shown on the Dashboard.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl">
        {sections.map((s) => (
          <div
            key={s.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold text-slate-800">{s.label}</p>
              <Toggle checked={s.visible} onChange={(visible) => setVisible(s.id, visible)} />
            </div>
            <p className="text-xs text-slate-400 mt-3">
              {s.visible ? "Shown on the Dashboard" : "Hidden from the Dashboard"}
            </p>
          </div>
        ))}

        {sections.length === 0 && (
          <p className="text-sm text-slate-400 col-span-2">No dashboard sections configured.</p>
        )}
      </div>

      <p className="text-xs text-slate-400 mt-6 max-w-2xl">
        Saved in the Node.js backend (config/dashboard-sections.json) and shared live with the Dashboard, same as
        connector status above.
      </p>
    </div>
  );
}
