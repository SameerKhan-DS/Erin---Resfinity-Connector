// Mirrors JsonPanel's shape (title bar + dark body), same animate-shimmer
// convention as PropertyCardSkeleton/PipelineFlowSkeleton — used anywhere a
// JsonPanel-shaped response is still loading.
const LINE_WIDTHS = [85, 62, 74, 45, 90, 55, 68, 40];

export default function JsonPanelSkeleton({ lines = 6 }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 bg-slate-50">
        <div className="h-4 w-32 rounded animate-shimmer" />
        <div className="h-4 w-16 rounded animate-shimmer" />
      </div>
      <div className="p-4 bg-slate-900 space-y-2.5">
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className="h-3 rounded animate-shimmer"
            style={{ width: `${LINE_WIDTHS[i % LINE_WIDTHS.length]}%` }}
          />
        ))}
      </div>
    </div>
  );
}
