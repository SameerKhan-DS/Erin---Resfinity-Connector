// Numbered pagination with ellipsis truncation for long page runs, e.g.:
// « 1 … 4 5 [6] 7 8 … 17 »
function pageList(current, total) {
  const pages = new Set([1, total, current, current - 1, current + 1]);
  return [...pages]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
}

export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  const pages = pageList(page, totalPages);

  return (
    <nav className="flex items-center justify-center gap-1 mt-4" aria-label="Search results pages">
      <button
        type="button"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        className="h-8 w-8 flex items-center justify-center rounded-lg text-sm font-medium text-slate-500 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none"
        aria-label="Previous page"
      >
        ‹
      </button>

      {pages.map((p, i) => {
        const prev = pages[i - 1];
        const showEllipsisBefore = prev !== undefined && p - prev > 1;
        return (
          <span key={p} className="flex items-center gap-1">
            {showEllipsisBefore && <span className="px-1 text-slate-400 text-sm select-none">…</span>}
            <button
              type="button"
              onClick={() => onChange(p)}
              aria-current={p === page ? "page" : undefined}
              className={`h-8 min-w-8 px-2 rounded-lg text-sm font-medium transition-colors ${
                p === page ? "bg-sky-600 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {p}
            </button>
          </span>
        );
      })}

      <button
        type="button"
        disabled={page === totalPages}
        onClick={() => onChange(page + 1)}
        className="h-8 w-8 flex items-center justify-center rounded-lg text-sm font-medium text-slate-500 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none"
        aria-label="Next page"
      >
        ›
      </button>
    </nav>
  );
}
