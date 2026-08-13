import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Topbar from "../layout/Topbar.jsx";
import JsonPanel from "../components/JsonPanel.jsx";
import StatCard from "../components/StatCard.jsx";
import PropertyCard from "../components/PropertyCard.jsx";
import Pagination from "../components/Pagination.jsx";
import { api } from "../lib/api.js";

const PAGE_SIZE = 12;

// checkIn/checkOut must span at least a typical villa minimum stay (commonly
// 7 nights) — TTS legitimately returns zero villas for shorter stays, which
// looks identical to a broken integration if the default here is too short.
const defaultForm = {
  location: "Corfu",
  guests: 2,
  checkIn: "2026-09-05",
  checkOut: "2026-09-12",
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [form, setForm] = useState(defaultForm);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showPipeline, setShowPipeline] = useState(false);
  const [page, setPage] = useState(1);

  async function handleSearch(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setPage(1);
    try {
      const response = await api.search(form);

      // connectorId stays "tts" (real backend id) — only the console label reads "Erin"
      const ttsConnector = response.pipeline?.connectors?.find((c) => c.connectorId === "tts");
      if (ttsConnector) {
        console.log("[Erin] raw API response:", ttsConnector.raw);
        console.log("[Erin] canonical villas after transform:", ttsConnector.canonical.hotels);
        console.log(`[Erin] ${ttsConnector.canonical.hotels.length} villa(s) returned for`, form);
      } else {
        console.warn("[Erin] no tts entry in pipeline.connectors — connector is disabled or not registered");
      }
      if (response.meta?.connectorErrors?.length) {
        console.error("[search] connector errors:", response.meta.connectorErrors);
      }

      setResult(response);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const aggregated = result?.pipeline?.aggregated;
  const totalRooms = aggregated?.hotels.reduce((sum, h) => sum + h.rooms.length, 0) ?? 0;
  const bestHotel = aggregated?.hotels[0];

  const totalPages = aggregated ? Math.max(1, Math.ceil(aggregated.hotels.length / PAGE_SIZE)) : 1;
  const pagedHotels = aggregated ? aggregated.hotels.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) : [];
  const rangeStart = aggregated && aggregated.hotels.length > 0 ? (page - 1) * PAGE_SIZE + 1 : 0;
  const rangeEnd = aggregated ? Math.min(page * PAGE_SIZE, aggregated.hotels.length) : 0;

  function goToPage(next) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function selectHotel(hotel) {
    navigate(`/property/${hotel.id}`, {
      state: { hotel, search: { checkIn: form.checkIn, checkOut: form.checkOut, guests: form.guests } },
    });
  }

  return (
    <div>
      <Topbar title="POC Dashboard" subtitle="Generic Supplier Connector Framework (POC)" />

      <form onSubmit={handleSearch} className="rounded-xl border border-slate-200 bg-white p-5 mb-6">
        <h2 className="font-semibold text-slate-800 mb-3">Search Availability</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label className="text-sm text-slate-600">
            Location
            <input
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </label>
          <label className="text-sm text-slate-600">
            Guests
            <input
              type="number"
              min="1"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.guests}
              onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}
            />
          </label>
          <label className="text-sm text-slate-600">
            Check-in
            <input
              type="date"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.checkIn}
              onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
            />
          </label>
          <label className="text-sm text-slate-600">
            Check-out
            <input
              type="date"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={form.checkOut}
              onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="mt-4 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2"
        >
          {loading ? "Searching..." : "Search Availability"}
        </button>
        {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
      </form>

      {result && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
            <StatCard label="Total Hotels" value={result.meta.totalHotels} hint="Across all suppliers" />
            <StatCard label="Total Rooms" value={totalRooms} hint="Available" />
            <StatCard
              label="Best Price"
              value={bestHotel ? `${bestHotel.currency} ${bestHotel.bestPrice.toFixed(2)}` : "-"}
            />
            <StatCard label="Flow Status" value={result.status} hint="All suppliers responded" />
            <StatCard label="Response Time" value={result.meta.responseTime} />
          </div>

          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-800">Properties</h2>
            <span className="text-sm text-slate-400">
              {aggregated.hotels.length > 0
                ? `Showing ${rangeStart}-${rangeEnd} of ${aggregated.hotels.length} — click a property to view rooms & book`
                : "Click a property to view rooms & book"}
            </span>
          </div>
          <div className="mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {pagedHotels.map((hotel) => (
                <PropertyCard key={hotel.id} hotel={hotel} onSelect={() => selectHotel(hotel)} />
              ))}
            </div>
            <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
          </div>

          <button
            className="text-sm font-medium text-sky-600 mb-3"
            onClick={() => setShowPipeline((v) => !v)}
          >
            {showPipeline ? "Hide" : "Show"} technical pipeline (Erin / Resfinity / canonical / aggregated / unified)
          </button>

          {showPipeline && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
                {result.pipeline.connectors.map((c) => (
                  <JsonPanel
                    key={c.connectorId}
                    title={`${c.label} Response`}
                    badge={c.format.toUpperCase()}
                    value={c.raw}
                  />
                ))}
                <JsonPanel
                  title="Canonical Business Model"
                  badge="JSON"
                  value={result.pipeline.connectors.map((c) => ({ connector: c.label, ...c.canonical }))}
                />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <JsonPanel title="Aggregated Result" badge="JSON" value={aggregated} />
                <JsonPanel
                  title="Unified Response (Output)"
                  badge="JSON"
                  value={{ status: result.status, meta: result.meta, data: result.data }}
                />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
