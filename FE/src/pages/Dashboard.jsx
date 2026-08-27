import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Topbar from "../layout/Topbar.jsx";
import StatCard from "../components/StatCard.jsx";
import PropertyCard from "../components/PropertyCard.jsx";
import PropertyCardSkeleton from "../components/PropertyCardSkeleton.jsx";
import PipelineFlow from "../components/PipelineFlow.jsx";
import PipelineFlowSkeleton from "../components/PipelineFlowSkeleton.jsx";
import TransformSection from "../components/TransformSection.jsx";
import TransformSectionSkeleton from "../components/TransformSectionSkeleton.jsx";
import Pagination from "../components/Pagination.jsx";
import { MapPinIcon, UsersIcon, CalendarIcon, SearchIcon } from "../components/icons.jsx";
import { api } from "../lib/api.js";
import { useDashboardSettings } from "../lib/DashboardSettingsContext.jsx";

const defaultForm = {
  location: "",
  guests: 2,
  checkIn: "2026-08-20",
  checkOut: "2026-08-22",
};

const PAGE_SIZE = 12;

function SearchField({ icon: Icon, label, children }) {
  return (
    <div className="flex-1 flex items-center gap-3 px-4 py-2.5">
      <Icon className="text-slate-400 shrink-0" />
      <div className="flex-1 min-w-0">
        <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-wide">{label}</label>
        {children}
      </div>
    </div>
  );
}

const fieldInputClass =
  "w-full border-0 p-0 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-0 bg-transparent";

export default function Dashboard() {
  const navigate = useNavigate();
  const { isVisible } = useDashboardSettings();
  const [form, setForm] = useState(defaultForm);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [locationGroups, setLocationGroups] = useState([]);

  useEffect(() => {
    api
      .listLocations()
      .then((res) => setLocationGroups(res.destinations ?? []))
      .catch(() => {});
  }, []);

  async function handleSearch(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await api.search(form);
      setResult(response);
      setPage(1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const aggregated = result?.pipeline?.aggregated;
  const totalRooms = aggregated?.hotels.reduce((sum, h) => sum + h.rooms.length, 0) ?? 0;
  const bestHotel = aggregated?.hotels[0];
  const totalPages = aggregated ? Math.ceil(aggregated.hotels.length / PAGE_SIZE) : 0;
  // The backend already returned and aggregated every matching property —
  // pagination here is purely about not mounting hundreds of PropertyCards
  // (each with an image) into the DOM at once.
  const pageHotels = aggregated?.hotels.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) ?? [];

  function goToPage(p) {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function selectHotel(hotel) {
    navigate(`/legacy/property/${hotel.id}`, {
      state: { hotel, search: { checkIn: form.checkIn, checkOut: form.checkOut, guests: form.guests } },
    });
  }

  return (
    <div>
      <Topbar title="POC Dashboard" subtitle="Generic Supplier Connector Framework (POC)" />

      {isVisible("search") && (
      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-slate-200 bg-white shadow-sm p-2 mb-6 flex flex-col sm:flex-row items-stretch divide-y sm:divide-y-0 sm:divide-x divide-slate-100"
      >
        <SearchField icon={MapPinIcon} label="Location">
          <select
            className={`${fieldInputClass} cursor-pointer`}
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          >
            <option value="">All destinations</option>
            {locationGroups.map((group) => (
              <optgroup key={group.country} label={group.country}>
                {group.regions.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </SearchField>
        <SearchField icon={UsersIcon} label="Guests">
          <input
            type="number"
            min="1"
            className={fieldInputClass}
            value={form.guests}
            onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}
          />
        </SearchField>
        <SearchField icon={CalendarIcon} label="Check-in">
          <input
            type="date"
            className={fieldInputClass}
            value={form.checkIn}
            onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
          />
        </SearchField>
        <SearchField icon={CalendarIcon} label="Check-out">
          <input
            type="date"
            className={fieldInputClass}
            value={form.checkOut}
            onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
          />
        </SearchField>

        <div className="flex items-center p-1.5 sm:pl-3">
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 transition-colors"
          >
            <SearchIcon width={16} height={16} />
            {loading ? "Searching..." : "Search"}
          </button>
        </div>
      </form>
      )}
      {error && <p className="text-sm text-red-600 -mt-4 mb-6">{error}</p>}

      {loading && (
        <>
          {isVisible("transform") && <TransformSectionSkeleton />}
          {isVisible("dataFlow") && <PipelineFlowSkeleton />}
          {isVisible("properties") && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <PropertyCardSkeleton key={i} />
              ))}
            </div>
          )}
        </>
      )}

      {result && !loading && (
        <>
          {isVisible("transform") && <TransformSection result={result} />}
          {isVisible("dataFlow") && <PipelineFlow result={result} />}

          {isVisible("stats") && (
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
          )}

          {isVisible("properties") && (
            <>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-slate-800">Properties</h2>
                <span className="text-sm text-slate-400">
                  {aggregated.hotels.length > 0
                    ? `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, aggregated.hotels.length)} of ${aggregated.hotels.length} · click a property to view rooms & book`
                    : "Click a property to view rooms & book"}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {pageHotels.map((hotel) => (
                  <PropertyCard key={hotel.id} hotel={hotel} onSelect={() => selectHotel(hotel)} />
                ))}
              </div>
              <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
            </>
          )}
        </>
      )}
    </div>
  );
}
