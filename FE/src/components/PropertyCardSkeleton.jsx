export default function PropertyCardSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
      <div className="h-36 animate-shimmer" />
      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="h-4 w-3/4 rounded animate-shimmer" />
        <div className="h-3 w-1/2 rounded animate-shimmer" />
        <div className="flex gap-1.5">
          <div className="h-4 w-14 rounded animate-shimmer" />
          <div className="h-4 w-16 rounded animate-shimmer" />
        </div>
        <div className="mt-auto flex items-end justify-between pt-2">
          <div className="space-y-1.5">
            <div className="h-2.5 w-8 rounded animate-shimmer" />
            <div className="h-5 w-20 rounded animate-shimmer" />
          </div>
          <div className="h-3 w-10 rounded animate-shimmer" />
        </div>
      </div>
    </div>
  );
}
