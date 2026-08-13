import { NavLink } from "react-router-dom";
import { useConnectors } from "../lib/ConnectorsContext.jsx";
import { LogoIcon, GridIcon, CalendarIcon, ClockIcon, ListIcon, CogIcon, ArchiveIcon } from "../components/icons.jsx";

const navItems = [
  { to: "/", label: "Dashboard", icon: GridIcon },
  { to: "/booking", label: "Create Booking", icon: CalendarIcon },
  { to: "/booking-status", label: "Booking Status", icon: ClockIcon },
  { to: "/logs", label: "Logs", icon: ListIcon },
  { to: "/admin/connectors", label: "Configuration", icon: CogIcon },
  // The real "erin" mock connector's own archive page still exists and works
  // at /admin/erin-archive (backend untouched) — just unlinked from nav here
  // so "Erin" in this UI unambiguously means the tts-backed archive below.
  { to: "/admin/tts-archive", label: "Erin Archive", icon: ArchiveIcon },
];

function connectorStatus(c) {
  if (c.available === false) return { label: "Not available", tone: "text-slate-500", dot: "bg-slate-600" };
  if (c.enabled) return { label: "Connected", tone: "text-emerald-400", dot: "bg-emerald-400" };
  return { label: "Disabled", tone: "text-slate-500", dot: "bg-slate-600" };
}

export default function Sidebar() {
  const { connectors } = useConnectors();

  return (
    <aside className="w-64 shrink-0 bg-slate-900 text-slate-200 flex flex-col h-screen sticky top-0">
      <div className="flex items-center gap-2 px-5 py-5 border-b border-slate-800">
        <div className="h-8 w-8 rounded-lg bg-sky-500 flex items-center justify-center text-white">
          <LogoIcon />
        </div>
        <span className="font-semibold text-white">Resfinity-POC</span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive ? "bg-sky-600 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`
            }
          >
            <Icon className="shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Supplier Connectors
        </p>
        <ul className="space-y-2">
          {connectors.map((c) => {
            const status = connectorStatus(c);
            return (
              <li key={c.id} className="rounded-lg bg-white/5 border border-white/5 px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-sm font-medium text-white truncate">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${status.dot}`} />
                    {c.label}
                  </span>
                  <span className="shrink-0 text-[10px] font-medium text-slate-500">v1.0.0</span>
                </div>
                <p className={`mt-0.5 text-xs ${status.tone}`}>{status.label}</p>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="px-5 py-4 border-t border-slate-800 text-[11px] text-slate-500 leading-snug">
        © 2026 Resfinity POC.
        <br />
        Internal demo build.
      </div>
    </aside>
  );
}
