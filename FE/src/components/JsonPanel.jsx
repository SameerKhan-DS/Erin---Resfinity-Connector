export default function JsonPanel({ title, badge, value }) {
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col min-w-0">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 bg-slate-50">
        <span className="text-sm font-semibold text-slate-700">{title}</span>
        {badge && (
          <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-200 text-slate-600">{badge}</span>
        )}
      </div>
      <pre className="flex-1 min-w-0 overflow-auto text-xs leading-relaxed bg-slate-900 text-slate-100 p-4 m-0 max-h-80">
        {text}
      </pre>
    </div>
  );
}
