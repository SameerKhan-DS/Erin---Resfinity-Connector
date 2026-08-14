import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import Sidebar from "./layout/Sidebar.jsx";
import { SpinnerIcon } from "./components/icons.jsx";
import Dashboard from "./pages/Dashboard.jsx";

// Dashboard is the landing route, so it stays eagerly bundled — everything
// else loads as its own chunk on first visit instead of bloating the initial
// bundle every user has to download up front.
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

export default function App() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 min-w-0 p-8 max-w-7xl">
        <Suspense fallback={<RouteLoading />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/property/:hotelId" element={<PropertyDetails />} />
            <Route path="/booking" element={<BookingFlow />} />
            <Route path="/booking-status" element={<BookingStatus />} />
            <Route path="/logs" element={<Logs />} />
            <Route path="/admin/connectors" element={<AdminConnectors />} />
            <Route path="/admin/erin-archive" element={<ErinArchive />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
