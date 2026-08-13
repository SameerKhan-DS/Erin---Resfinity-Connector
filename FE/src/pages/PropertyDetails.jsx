import { useLocation, useNavigate, useParams } from "react-router-dom";
import Topbar from "../layout/Topbar.jsx";
import { displaySupplierName } from "../lib/connectorDisplay.js";

function formatDistance(meters) {
  if (typeof meters !== "number") return null;
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)}km` : `${meters}m`;
}

export default function PropertyDetails() {
  const { hotelId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const hotel = state?.hotel;
  const search = state?.search;

  if (!hotel) {
    return (
      <div>
        <Topbar title="Property" subtitle={hotelId} />
        <div className="rounded-xl border border-slate-200 bg-white p-6 max-w-lg">
          <p className="text-sm text-slate-600 mb-4">
            No property data to show here — open this page by clicking a result card from a search.
          </p>
          <button
            className="rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium px-4 py-2"
            onClick={() => navigate("/")}
          >
            Back to search
          </button>
        </div>
      </div>
    );
  }

  const stars = hotel.categories?.[0] ?? 0;

  const facts = [
    hotel.bedrooms != null && `${hotel.bedrooms} bedroom${hotel.bedrooms === 1 ? "" : "s"}`,
    hotel.bathrooms != null && `${hotel.bathrooms} bathroom${hotel.bathrooms === 1 ? "" : "s"}`,
    hotel.maxOccupancy != null && `Sleeps ${hotel.maxOccupancy}`,
    hotel.pools > 0 && `${hotel.pools} pool${hotel.pools > 1 ? "s" : ""}`,
  ].filter(Boolean);

  const beachDistance = formatDistance(hotel.distanceFromBeach);
  const airportDistance = formatDistance(hotel.distanceFromAirport);
  const amenities = hotel.amenities ?? [];

  function bookRoom(room) {
    navigate("/booking", {
      state: {
        hotelId: hotel.id,
        hotelName: hotel.name,
        roomId: room.roomType,
        checkIn: search?.checkIn,
        checkOut: search?.checkOut,
        guests: search?.guests,
      },
    });
  }

  return (
    <div>
      <button className="text-sm text-sky-600 font-medium mb-4" onClick={() => navigate(-1)}>
        ← Back to results
      </button>

      <Topbar
        title={hotel.name}
        subtitle={`${stars > 0 ? "★".repeat(stars) + " · " : ""}${hotel.rooms.length} room type${
          hotel.rooms.length > 1 ? "s" : ""
        } available${hotel.location ? ` · ${hotel.location}` : ""}`}
      />

      <div className="relative h-64 rounded-xl bg-gradient-to-br from-sky-100 to-sky-50 flex items-center justify-center text-sky-300 text-6xl font-bold mb-4 overflow-hidden">
        {hotel.image ? (
          <img src={hotel.image} alt={hotel.name} className="w-full h-full object-cover" />
        ) : (
          hotel.name.charAt(0)
        )}
        {hotel.photoCount > 1 && (
          <span className="absolute bottom-2 right-2 text-xs font-medium px-2 py-1 rounded bg-black/55 text-white">
            {hotel.photoCount} photos
          </span>
        )}
      </div>

      {(facts.length > 0 || beachDistance || airportDistance) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 mb-4">
          {facts.map((fact) => (
            <span key={fact}>{fact}</span>
          ))}
          {beachDistance && <span>{beachDistance} to beach</span>}
          {airportDistance && <span>{airportDistance} to airport</span>}
          {hotel.allowsPets && <span>Pet friendly</span>}
        </div>
      )}

      {amenities.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {amenities.map((a) => (
            <span key={a} className="text-xs font-medium px-2 py-1 rounded bg-emerald-50 text-emerald-700">
              {a}
            </span>
          ))}
        </div>
      )}

      {hotel.description && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 mb-6 max-w-3xl">
          <p className="text-sm text-slate-600 leading-relaxed">{hotel.description}</p>
        </div>
      )}

      <h2 className="font-semibold text-slate-800 mb-3">Rooms</h2>
      <div className="space-y-3 max-w-2xl">
        {hotel.rooms.map((room) => (
          <div
            key={`${room.roomType}::${room.board}`}
            className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-4"
          >
            <div>
              <p className="font-medium text-slate-800">{room.roomType}</p>
              <p className="text-sm text-slate-500">
                {room.board} · {room.availability} available
              </p>
              <div className="flex flex-wrap gap-1 mt-1">
                {room.suppliers.map((s) => (
                  <span
                    key={s.name}
                    className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-500"
                  >
                    {displaySupplierName(s.name)} · {room.currency} {s.price.toFixed(2)}
                  </span>
                ))}
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-lg font-bold text-slate-900">
                {room.currency} {room.price.toFixed(2)}
              </p>
              <button
                className="mt-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium px-4 py-2"
                onClick={() => bookRoom(room)}
              >
                Book Now
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
