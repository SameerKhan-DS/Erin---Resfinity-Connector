export default function TransformSectionSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden mb-6">
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-5 flex items-center gap-4">
        <div className="h-11 w-11 rounded-xl bg-white/10 animate-pulse shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-56 rounded bg-white/10 animate-pulse" />
          <div className="h-3 w-80 rounded bg-white/10 animate-pulse" />
        </div>
      </div>

      <div className="p-6">
        <div className="h-14 rounded-xl animate-shimmer mb-5" />
        <div className="h-14 rounded-xl animate-shimmer mb-5" />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="h-16 animate-shimmer" />
              <div className="h-48 animate-shimmer mt-px" />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 rounded-xl animate-shimmer" />
          ))}
        </div>
      </div>
    </div>
  );
}
