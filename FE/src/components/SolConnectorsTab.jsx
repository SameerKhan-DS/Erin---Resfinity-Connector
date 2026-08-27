import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import Toggle from "./Toggle.jsx";

function ConnectorCard({ connector, onToggle }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-slate-800">{connector.label}</p>
          <span className="inline-block mt-1 text-[11px] font-mono font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
            {connector.type}
          </span>
        </div>
        <Toggle checked={connector.enabled} onChange={(enabled) => onToggle(connector.id, enabled)} />
      </div>
      <p className="text-xs text-slate-400 mt-3">
        {connector.enabled ? "Available for use" : "Disabled — requests using it are rejected"}
      </p>
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="h-4 w-28 rounded animate-shimmer" />
          <div className="h-3 w-14 rounded animate-shimmer" />
        </div>
        <div className="h-7 w-12 rounded-full animate-shimmer" />
      </div>
      <div className="h-3 w-36 rounded animate-shimmer mt-4" />
    </div>
  );
}

export default function SolConnectorsTab({ onBusyChange }) {
  const [connectors, setConnectors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => onBusyChange?.(loading), [loading, onBusyChange]);

  function refresh() {
    setLoading(true);
    api
      .listSolConnectors()
      .then((data) => setConnectors(data.connectors))
      .finally(() => setLoading(false));
  }

  useEffect(refresh, []);

  async function toggle(id, enabled) {
    await api.setSolConnectorEnabled(id, enabled);
    refresh();
  }

  const sources = connectors.filter((c) => c.role === "SOURCE");
  const consumers = connectors.filter((c) => c.role === "CONSUMER");

  return (
    <div>
      <p className="text-sm text-slate-500 mb-6 max-w-2xl">
        SOL's own connector registry (<code className="text-xs">ConnectorConfig</code>) — separate from the old
        Configuration page, which manages a different, unrelated on/off system for the old live-search flow. This
        toggle actually gates SOL ingestion (enforced since Phase 3): disable a source here and the Ingestion tab
        will refuse to run it.
      </p>

      <h3 className="font-semibold text-slate-800 mb-1">Sources</h3>
      <p className="text-xs text-slate-400 mb-3">Feed data INTO the canonical model — used by the Ingestion tab.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mb-8">
        {loading && (
          <>
            <CardSkeleton />
            <CardSkeleton />
          </>
        )}
        {!loading && sources.map((c) => <ConnectorCard key={c.id} connector={c} onToggle={toggle} />)}
        {!loading && sources.length === 0 && (
          <p className="text-sm text-slate-400 col-span-2">No source connectors registered.</p>
        )}
      </div>

      <h3 className="font-semibold text-slate-800 mb-1">Consumer formats</h3>
      <p className="text-xs text-slate-400 mb-3">
        How canonical data is shaped going OUT — used by the Projection tab's <code className="text-xs">format</code>{" "}
        selector.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl">
        {loading && (
          <>
            <CardSkeleton />
            <CardSkeleton />
          </>
        )}
        {!loading && consumers.map((c) => <ConnectorCard key={c.id} connector={c} onToggle={toggle} />)}
        {!loading && consumers.length === 0 && (
          <p className="text-sm text-slate-400 col-span-2">No consumer formats registered yet.</p>
        )}
      </div>
    </div>
  );
}
