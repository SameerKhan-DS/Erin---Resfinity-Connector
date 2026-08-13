import { Routes, Route } from "react-router-dom";
import Sidebar from "./layout/Sidebar.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import PropertyDetails from "./pages/PropertyDetails.jsx";
import BookingFlow from "./pages/BookingFlow.jsx";
import BookingStatus from "./pages/BookingStatus.jsx";
import Logs from "./pages/Logs.jsx";
import AdminConnectors from "./pages/AdminConnectors.jsx";
import ConnectorArchive from "./pages/ConnectorArchive.jsx";

export default function App() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-8 max-w-7xl">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/property/:hotelId" element={<PropertyDetails />} />
          <Route path="/booking" element={<BookingFlow />} />
          <Route path="/booking-status" element={<BookingStatus />} />
          <Route path="/logs" element={<Logs />} />
          <Route path="/admin/connectors" element={<AdminConnectors />} />
          <Route
            path="/admin/erin-archive"
            element={<ConnectorArchive connectorId="erin" label="Erin" targetFormatLabel="Resfinity XML" />}
          />
          {/* connectorId stays "tts" (real backend/API id) — only the display label is "Erin" */}
          <Route
            path="/admin/tts-archive"
            element={<ConnectorArchive connectorId="tts" label="Erin" targetFormatLabel="Resfinity XML" />}
          />
        </Routes>
      </main>
    </div>
  );
}
