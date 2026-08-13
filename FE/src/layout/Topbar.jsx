import { useEffect, useState } from "react";

export default function Topbar({ title, subtitle }) {
  const [connected, setConnected] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/health")
      .then((res) => res.json())
      .then(() => !cancelled && setConnected(true))
      .catch(() => !cancelled && setConnected(false));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="text-slate-500 mt-1">{subtitle}</p>}
      </div>
      <span
        className={`flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium ${
          connected ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-500"
        }`}
      >
        <span className={`h-2 w-2 rounded-full ${connected ? "bg-emerald-500" : "bg-slate-400"}`} />
        {connected === null ? "Checking..." : connected ? "Connected" : "Backend offline"}
      </span>
    </div>
  );
}
