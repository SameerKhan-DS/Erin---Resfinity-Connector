import { ChevronDownIcon } from "./icons.jsx";

function pageWindow(current, total) {
  const pages = new Set([1, total, current, current - 1, current + 1]);
  return Array.from(pages)
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
}

export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  const pages = pageWindow(page, totalPages);

  return (
    <nav className="flex items-center justify-center gap-1 mt-6" aria-label="Pagination">
      <button
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        className="h-8 w-8 rounded-lg border border-slate-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-slate-500 hover:border-sky-300 transition-colors"
        aria-label="Previous page"
      >
        <ChevronDownIcon width={14} height={14} className="rotate-90" />
      </button>

      {pages.map((p, i) => {
        const prev = pages[i - 1];
        const gap = prev != null && p - prev > 1;
        return (
          <span key={p} className="flex items-center gap-1">
            {gap && <span className="px-1 text-slate-300 text-sm">…</span>}
            <button
              onClick={() => onChange(p)}
              className={`h-8 min-w-8 px-2 rounded-lg text-sm font-medium transition-colors ${
                p === page ? "bg-sky-600 text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-sky-300"
              }`}
            >
              {p}
            </button>
          </span>
        );
      })}

      <button
        onClick={() => onChange(page + 1)}
        disabled={page === totalPages}
        className="h-8 w-8 rounded-lg border border-slate-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-slate-500 hover:border-sky-300 transition-colors"
        aria-label="Next page"
      >
        <ChevronDownIcon width={14} height={14} className="-rotate-90" />
      </button>
    </nav>
  );
}
