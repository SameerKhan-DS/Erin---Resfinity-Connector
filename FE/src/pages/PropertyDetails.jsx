import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Topbar from "../layout/Topbar.jsx";
import { BedIcon, BathIcon, PoolIcon, MapPinIcon, CheckBadgeIcon } from "../components/icons.jsx";

function StatPill({ icon: Icon, value, label }) {
  if (value == null) return null;
  return (
    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
      <Icon className="text-slate-400 shrink-0" />
      <span className="text-sm">
        <span className="font-semibold text-slate-800">{value}</span>{" "}
        <span className="text-slate-500">{label}</span>
      </span>
    </div>
  );
}

export default function PropertyDetails() {
  const { hotelId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const hotel = state?.hotel;
  const search = state?.search;
  const [activeImage, setActiveImage] = useState(0);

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
            onClick={() => navigate("/legacy")}
          >
            Back to search
          </button>
        </div>
      </div>
    );
  }

  const stars = hotel.categories?.[0] ?? 0;
  const details = hotel.details;
  const images = details?.images ?? [];
  const locationLabel = [details?.location?.resort, details?.location?.region, details?.location?.country]
    .filter(Boolean)
    .join(", ");

  function bookRoom(room) {
    navigate("/legacy/booking", {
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
        subtitle={
          <>
            {stars > 0 && <span className="text-amber-500 mr-1">{"★".repeat(stars)}</span>}
            {locationLabel && (
              <span className="inline-flex items-center gap-1 align-middle">
                <MapPinIcon width={14} height={14} className="text-slate-400" />
                {locationLabel}
              </span>
            )}
          </>
        }
      />

      {images.length > 0 ? (
        <div className="mb-6">
          <div className="h-80 rounded-xl overflow-hidden bg-slate-100">
            <img src={images[activeImage]} alt={hotel.name} className="h-full w-full object-cover" />
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 mt-2 overflow-x-auto pb-1">
              {images.slice(0, 12).map((src, i) => (
                <button
                  key={src}
                  onClick={() => setActiveImage(i)}
                  className={`h-16 w-24 shrink-0 rounded-lg overflow-hidden border-2 transition-colors ${
                    i === activeImage ? "border-sky-500" : "border-transparent"
                  }`}
                >
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="h-48 rounded-xl bg-gradient-to-br from-sky-100 to-sky-50 flex items-center justify-center text-sky-300 text-6xl font-bold mb-6">
          {hotel.name.charAt(0)}
        </div>
      )}

      {details && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <StatPill icon={BedIcon} value={details.bedrooms} label="bedrooms" />
          <StatPill icon={BathIcon} value={details.bathrooms} label="bathrooms" />
          <StatPill icon={PoolIcon} value={details.pools} label="pool(s)" />
          <StatPill icon={CheckBadgeIcon} value={details.maxOccupancy} label="max guests" />
        </div>
      )}

      {details?.description && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 mb-6 max-w-3xl">
          <h2 className="font-semibold text-slate-800 mb-2">About this property</h2>
          <p className="text-sm text-slate-600 leading-relaxed">{details.description}</p>
        </div>
      )}

      {details?.amenities?.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 mb-6 max-w-3xl">
          <h2 className="font-semibold text-slate-800 mb-3">Amenities</h2>
          <div className="flex flex-wrap gap-2">
            {details.amenities.map((a) => (
              <span
                key={a}
                className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700"
              >
                <CheckBadgeIcon width={13} height={13} />
                {a}
              </span>
            ))}
          </div>
        </div>
      )}

      {details?.distances && Object.values(details.distances).some(Boolean) && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 mb-6 max-w-3xl">
          <h2 className="font-semibold text-slate-800 mb-3">Distances</h2>
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            {details.distances.beach && (
              <div><dt className="text-slate-400 text-xs">Beach</dt><dd className="font-medium text-slate-700">{details.distances.beach}</dd></div>
            )}
            {details.distances.airport && (
              <div><dt className="text-slate-400 text-xs">Airport</dt><dd className="font-medium text-slate-700">{details.distances.airport}</dd></div>
            )}
            {details.distances.restaurant && (
              <div><dt className="text-slate-400 text-xs">Restaurant</dt><dd className="font-medium text-slate-700">{details.distances.restaurant}</dd></div>
            )}
            {details.distances.shop && (
              <div><dt className="text-slate-400 text-xs">Shop</dt><dd className="font-medium text-slate-700">{details.distances.shop}</dd></div>
            )}
          </dl>
        </div>
      )}

      <h2 className="font-semibold text-slate-800 mb-3">Rooms</h2>
      <div className="space-y-3 max-w-3xl">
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
                    {s.name} · {room.currency} {s.price.toFixed(2)}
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
