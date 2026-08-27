import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { api } from "../lib/api.js";
import { useAdminAuth } from "../lib/AdminAuthContext.jsx";
import {
  LogoIcon,
  GridIcon,
  CalendarIcon,
  ClockIcon,
  ListIcon,
  CogIcon,
  ArchiveIcon,
  DatabaseIcon,
  ChevronDownIcon,
  ShareIcon,
  UsersIcon,
} from "../components/icons.jsx";

const mainNavItems = [
  { to: "/", label: "SOL Platform", icon: DatabaseIcon },
  { to: "/connectors", label: "Connectors", icon: ShareIcon },
  { to: "/consumers", label: "Consumers", icon: UsersIcon },
];

// Pre-SOL app — kept fully reachable at /legacy/*, nothing here was
// deleted, but not listed in the sidebar by default — collapsed behind the
// "Show legacy app" toggle below instead of shown alongside SOL Platform as
// if it were equally "the app" now.
const legacyNavItems = [
  { to: "/legacy", label: "Dashboard", icon: GridIcon },
  { to: "/legacy/booking", label: "Create Booking", icon: CalendarIcon },
  { to: "/legacy/booking-status", label: "Booking Status", icon: ClockIcon },
  { to: "/legacy/logs", label: "Logs", icon: ListIcon },
  { to: "/legacy/admin/connectors", label: "Configuration", icon: CogIcon },
  { to: "/legacy/admin/erin-archive", label: "Erin Archive", icon: ArchiveIcon },
];

// UX only — real protection is BE's ENABLE_LEGACY_APP (sol/legacyGate.js),
// which actually 404s the legacy routes regardless of this. This just keeps
// the nav honest about what's actually reachable rather than advertising a
// dead end. Defaults enabled, same convention as the BE flag.
const LEGACY_APP_ENABLED = import.meta.env.VITE_ENABLE_LEGACY_APP !== "false";

// SOL SOURCE connectors only ever have real backing code (seedKnownConnectors
// only seeds rows this build actually implements) — no "not implemented"
// state to account for here, unlike the legacy system's placeholders.
function connectorStatus(c) {
  if (c.enabled) return { label: "Connected", tone: "text-emerald-400", dot: "bg-emerald-400" };
  return { label: "Disabled", tone: "text-slate-500", dot: "bg-slate-600" };
}

export default function Sidebar() {
  const [showLegacy, setShowLegacy] = useState(false);
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  // SOL's real source registry (ConnectorConfig role=SOURCE) — today exactly
  // ERIN, since it's the only source with real ingestion code. Deliberately
  // NOT the shared ConnectorsContext (that's the old, unrelated
  // connectors.json system AdminConnectors.jsx still genuinely owns) —
  // fetched directly here since the Sidebar is this data's only consumer.
  const [connectors, setConnectors] = useState([]);

  useEffect(() => {
    // /admin/sol/connectors now requires a real session (Phase 10) — only
    // worth asking once we actually have one, rather than firing a request
    // that's guaranteed to 401 while sitting on the login page.
    if (!admin) return;
    api
      .listSolConnectors({ role: "SOURCE" })
      .then(({ connectors }) => setConnectors(connectors))
      .catch(() => {});
  }, [admin]);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <aside className="w-64 shrink-0 bg-slate-900 text-slate-200 flex flex-col h-screen sticky top-0">
      <div className="flex items-center gap-2 px-5 py-5 border-b border-slate-800">
        <div className="h-8 w-8 rounded-lg bg-sky-500 flex items-center justify-center text-white">
          <LogoIcon />
        </div>
        <span className="font-semibold text-white">SOL-POC</span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {mainNavItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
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

        {LEGACY_APP_ENABLED && (
          <>
            <button
              type="button"
              onClick={() => setShowLegacy((v) => !v)}
              className="flex w-full items-center justify-between rounded-lg px-3 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600 hover:text-slate-400"
            >
              Show legacy app
              <ChevronDownIcon width={12} height={12} className={`transition-transform ${showLegacy ? "rotate-180" : ""}`} />
            </button>
            {showLegacy &&
              legacyNavItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/legacy"}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive ? "bg-sky-600 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"
                    }`
                  }
                >
                  <Icon className="shrink-0" />
                  {label}
                </NavLink>
              ))}
          </>
        )}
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

      <div className="px-4 py-3 border-t border-slate-800">
        {admin ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{admin.name}</p>
              <p className="text-xs text-slate-500 truncate">{admin.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="shrink-0 text-xs font-medium text-slate-400 hover:text-white"
            >
              Log out
            </button>
          </div>
        ) : (
          <NavLink to="/login" className="text-sm font-medium text-sky-400 hover:text-sky-300">
            Log in
          </NavLink>
        )}
      </div>

      <div className="px-5 py-4 border-t border-slate-800 text-[11px] text-slate-500 leading-snug">
        © 2026 SOL-POC.
        <br />
        Internal demo build.
      </div>
    </aside>
  );
}
