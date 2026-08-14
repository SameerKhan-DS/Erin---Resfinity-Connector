const STAGE_WIDTHS = ["w-40", "w-48", "w-36", "w-40", "w-40"];

export default function PipelineFlowSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="h-5 w-20 rounded animate-shimmer" />
        <div className="h-4 w-36 rounded animate-shimmer" />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {STAGE_WIDTHS.map((width, i) => (
          <div key={i} className="flex items-center gap-1.5 shrink-0">
            <div className={`h-9 ${width} rounded-lg animate-shimmer`} />
            {i < STAGE_WIDTHS.length - 1 && <div className="h-3 w-3 shrink-0 rounded-full animate-shimmer" />}
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-lg border border-slate-200 overflow-hidden">
        <div className="h-9 animate-shimmer" />
        <div className="h-64 animate-shimmer mt-px" />
      </div>
    </div>
  );
}
