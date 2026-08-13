import { displaySupplierName } from "../lib/connectorDisplay.js";

function formatDistance(meters) {
  if (typeof meters !== "number") return null;
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)}km` : `${meters}m`;
}

const MAX_AMENITY_BADGES = 3;

export default function PropertyCard({ hotel, onSelect }) {
  const stars = hotel.categories?.[0] ?? 0;

  const facts = [
    hotel.bedrooms != null && `${hotel.bedrooms} bed`,
    hotel.bathrooms != null && `${hotel.bathrooms} bath`,
    hotel.maxOccupancy != null && `Sleeps ${hotel.maxOccupancy}`,
    hotel.pools > 0 && `${hotel.pools} pool${hotel.pools > 1 ? "s" : ""}`,
  ].filter(Boolean);

  const beachDistance = formatDistance(hotel.distanceFromBeach);
  const amenities = hotel.amenities ?? [];
  const shownAmenities = amenities.slice(0, MAX_AMENITY_BADGES);
  const extraAmenityCount = amenities.length - shownAmenities.length;

  return (
    <button
      type="button"
      onClick={onSelect}
      className="text-left rounded-xl border border-slate-200 bg-white overflow-hidden hover:shadow-md hover:border-sky-300 transition-all flex flex-col"
    >
      <div className="relative h-28 bg-gradient-to-br from-sky-100 to-sky-50 flex items-center justify-center text-sky-300 text-4xl font-bold overflow-hidden">
        {hotel.image ? (
          <img src={hotel.image} alt={hotel.name} className="w-full h-full object-cover" />
        ) : (
          hotel.name.charAt(0)
        )}
        {hotel.photoCount > 1 && (
          <span className="absolute bottom-1.5 right-1.5 text-[10px] font-medium px-1.5 py-0.5 rounded bg-black/55 text-white">
            {hotel.photoCount} photos
          </span>
        )}
      </div>
      <div className="p-4 flex-1 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-slate-800 leading-snug">{hotel.name}</h3>
          {stars > 0 && <span className="text-amber-500 text-xs whitespace-nowrap shrink-0">{"★".repeat(stars)}</span>}
        </div>

        {hotel.location && <p className="text-xs text-slate-400 -mt-1">{hotel.location}</p>}

        {(facts.length > 0 || beachDistance) && (
          <p className="text-xs text-slate-500">
            {facts.join(" · ")}
            {facts.length > 0 && beachDistance && " · "}
            {beachDistance && `${beachDistance} to beach`}
          </p>
        )}

        {hotel.description && <p className="text-xs text-slate-400 line-clamp-2">{hotel.description}</p>}

        {(shownAmenities.length > 0 || hotel.allowsPets) && (
          <div className="flex flex-wrap gap-1">
            {shownAmenities.map((a) => (
              <span key={a} className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                {a}
              </span>
            ))}
            {extraAmenityCount > 0 && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                +{extraAmenityCount} more
              </span>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-1">
          {hotel.suppliers.map((s) => (
            <span key={s.name} className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
              {displaySupplierName(s.name)}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-end justify-between pt-2">
          <div>
            <p className="text-xs text-slate-400">From</p>
            <p className="text-lg font-bold text-slate-900">
              {hotel.currency} {hotel.bestPrice.toFixed(2)}
            </p>
          </div>
          <span className="text-xs text-slate-400">{hotel.availability} left</span>
        </div>
      </div>
    </button>
  );
}
