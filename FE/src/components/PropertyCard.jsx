import { BedIcon, BathIcon, MapPinIcon } from "./icons.jsx";

export default function PropertyCard({ hotel, onSelect }) {
  const stars = hotel.categories?.[0] ?? 0;
  const details = hotel.details;
  const coverImage = details?.images?.[0];
  // Erin's cards show resort + country (region is a bit much for a compact
  // card); Resfinity's mock only ever sets region, so fall back to that.
  const locationLabel =
    [details?.location?.resort, details?.location?.country].filter(Boolean).join(", ") ||
    details?.location?.region ||
    "";

  return (
    <button
      onClick={onSelect}
      className="text-left rounded-xl border border-slate-200 bg-white overflow-hidden hover:shadow-md hover:border-sky-300 transition-all flex flex-col"
    >
      <div className="h-36 bg-gradient-to-br from-sky-100 to-sky-50 flex items-center justify-center text-sky-300 text-4xl font-bold overflow-hidden">
        {coverImage ? (
          <img src={coverImage} alt={hotel.name} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          hotel.name.charAt(0)
        )}
      </div>
      <div className="p-4 flex-1 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-slate-800 leading-snug">{hotel.name}</h3>
          {stars > 0 && <span className="text-amber-500 text-xs whitespace-nowrap shrink-0">{"★".repeat(stars)}</span>}
        </div>

        {locationLabel && (
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <MapPinIcon width={13} height={13} className="shrink-0 text-slate-400" />
            <span className="truncate">{locationLabel}</span>
          </p>
        )}

        {details && (details.bedrooms != null || details.bathrooms != null) && (
          <div className="flex items-center gap-3 text-xs text-slate-500">
            {details.bedrooms != null && (
              <span className="flex items-center gap-1">
                <BedIcon width={14} height={14} /> {details.bedrooms}
              </span>
            )}
            {details.bathrooms != null && (
              <span className="flex items-center gap-1">
                <BathIcon width={14} height={14} /> {details.bathrooms}
              </span>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-1">
          {hotel.suppliers.map((s) => (
            <span key={s.name} className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
              {s.name}
            </span>
          ))}
          {details?.amenities?.slice(0, 2).map((a) => (
            <span key={a} className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-sky-50 text-sky-600">
              {a}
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
