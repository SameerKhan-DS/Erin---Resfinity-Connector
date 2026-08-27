import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Sidebar from "./layout/Sidebar.jsx";
import { SpinnerIcon } from "./components/icons.jsx";
import { useAdminAuth } from "./lib/AdminAuthContext.jsx";
import SolPlatform from "./pages/SolPlatform.jsx";
import Login from "./pages/Login.jsx";

// SOL Platform is the landing route now (this POC's actual point), so it
// stays eagerly bundled — everything else, including the pre-SOL app, loads
// as its own chunk on first visit instead of bloating the initial bundle.
const SolConnectors = lazy(() => import("./pages/SolConnectors.jsx"));
const SolConsumers = lazy(() => import("./pages/SolConsumers.jsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const PropertyDetails = lazy(() => import("./pages/PropertyDetails.jsx"));
const BookingFlow = lazy(() => import("./pages/BookingFlow.jsx"));
const BookingStatus = lazy(() => import("./pages/BookingStatus.jsx"));
const Logs = lazy(() => import("./pages/Logs.jsx"));
const AdminConnectors = lazy(() => import("./pages/AdminConnectors.jsx"));
const ErinArchive = lazy(() => import("./pages/ErinArchive.jsx"));

function RouteLoading() {
  return (
    <div className="flex items-center gap-2 text-sm text-slate-400 py-10">
      <SpinnerIcon width={16} height={16} className="animate-spin" />
      Loading...
    </div>
  );
}

// Only guards SOL Platform's own routes — the legacy app's own admin
// surface (/legacy/admin/*) is untouched, out of scope for this phase (see
// plan.md's Phase 10). Checks the REAL session (via AdminAuthContext, which
// asks the server), not just "is there a cookie" — a stale/expired cookie
// still needs a real 401 round trip to know it's dead.
function RequireAdmin({ children }) {
  const { admin, checking } = useAdminAuth();
  if (checking) return <RouteLoading />;
  if (!admin) return <Navigate to="/login" replace />;
  return children;
}

// Real protection for the FE side of the ENABLE_LEGACY_APP kill switch —
// hiding the Sidebar's toggle (Sidebar.jsx) is only UX; this is what stops
// someone reaching /legacy/* by typing the URL directly. The actual
// security boundary is still the backend (sol/legacyGate.js 404s the
// underlying API routes regardless) — this just keeps the FE from
// rendering a page whose data it can no longer fetch.
const LEGACY_APP_ENABLED = import.meta.env.VITE_ENABLE_LEGACY_APP !== "false";

function RequireLegacyEnabled({ children }) {
  if (!LEGACY_APP_ENABLED) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const location = useLocation();
  // The login page has no business showing the app's nav before you're
  // authenticated — it's its own standalone screen, not content living
  // inside the app shell. Checked by pathname rather than restructuring
  // into nested layout routes, since this is the one page that needs to
  // differ — not worth the bigger refactor for a single exception.
  const isLoginPage = location.pathname === "/login";

  const routes = (
    <Suspense fallback={<RouteLoading />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<RequireAdmin><SolPlatform /></RequireAdmin>} />
        <Route path="/connectors" element={<RequireAdmin><SolConnectors /></RequireAdmin>} />
        <Route path="/consumers" element={<RequireAdmin><SolConsumers /></RequireAdmin>} />
        {/* Pre-SOL app — kept reachable, not deleted, just no longer the
            default landing experience. Each route gated by
            RequireLegacyEnabled — see its own comment above. */}
        <Route path="/legacy" element={<RequireLegacyEnabled><Dashboard /></RequireLegacyEnabled>} />
        <Route
          path="/legacy/property/:hotelId"
          element={<RequireLegacyEnabled><PropertyDetails /></RequireLegacyEnabled>}
        />
        <Route path="/legacy/booking" element={<RequireLegacyEnabled><BookingFlow /></RequireLegacyEnabled>} />
        <Route
          path="/legacy/booking-status"
          element={<RequireLegacyEnabled><BookingStatus /></RequireLegacyEnabled>}
        />
        <Route path="/legacy/logs" element={<RequireLegacyEnabled><Logs /></RequireLegacyEnabled>} />
        <Route
          path="/legacy/admin/connectors"
          element={<RequireLegacyEnabled><AdminConnectors /></RequireLegacyEnabled>}
        />
        <Route
          path="/legacy/admin/erin-archive"
          element={<RequireLegacyEnabled><ErinArchive /></RequireLegacyEnabled>}
        />
      </Routes>
    </Suspense>
  );

  if (isLoginPage) {
    return routes;
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 min-w-0 p-8 max-w-7xl">{routes}</main>
    </div>
  );
}
