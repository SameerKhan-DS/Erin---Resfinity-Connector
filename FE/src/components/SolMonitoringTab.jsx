import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import Pagination from "./Pagination.jsx";
import JsonPanel from "./JsonPanel.jsx";
import { ChevronDownIcon } from "./icons.jsx";

const PAGE_SIZE = 10;

const STATUS_STYLES = {
  SUCCESS: "bg-emerald-100 text-emerald-700",
  FAILED: "bg-red-100 text-red-700",
  PARTIAL_FAILURE: "bg-amber-100 text-amber-700",
  RUNNING: "bg-sky-100 text-sky-700",
};

function StatusPill({ status }) {
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_STYLES[status] ?? "bg-slate-100 text-slate-600"}`}>
      {status}
    </span>
  );
}

function logStatusClass(status) {
  return status === "error" ? "text-red-600" : status === "success" ? "text-emerald-600" : "text-slate-500";
}

// A run over e.g. 200 search-ingested properties produces 200 near-identical
// "persist / success" audit entries — rendering all of them flat is the
// "long road" problem. Consecutive entries sharing the same stage+status
// collapse into one summary line (expandable); an "error" status never
// collapses, since those are the entries that actually matter to see.
function groupAuditLogs(logs) {
  const groups = [];
  for (const log of logs) {
    const last = groups[groups.length - 1];
    if (last && last.stage === log.stage && last.status === log.status && last.status !== "error") {
      last.items.push(log);
    } else {
      groups.push({ key: log.id, stage: log.stage, status: log.status, items: [log] });
    }
  }
  return groups;
}

function AuditLogRow({ log }) {
  return (
    <li className="flex items-start gap-3 text-sm">
      <span className="shrink-0 text-xs font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 mt-0.5">{log.stage}</span>
      <div className="min-w-0">
        <span className={`text-xs font-medium mr-2 ${logStatusClass(log.status)}`}>{log.status}</span>
        <span className="text-slate-600 break-words">{log.message}</span>
      </div>
    </li>
  );
}

function AuditLogGroup({ group, expanded, onToggle }) {
  if (group.items.length === 1) return <AuditLogRow log={group.items[0]} />;

  return (
    <li>
      <button onClick={onToggle} className="flex items-center gap-3 text-sm w-full text-left group">
        <span className="shrink-0 text-xs font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">{group.stage}</span>
        <span className={`text-xs font-medium ${logStatusClass(group.status)}`}>{group.status}</span>
        <span className="text-slate-500">— {group.items.length} entries</span>
        <ChevronDownIcon
          width={12}
          height={12}
          className={`text-slate-400 transition-transform ${expanded ? "rotate-180" : ""}`}
        />
      </button>
      {expanded && (
        <ol className="mt-2 ml-3 space-y-1.5 border-l border-slate-100 pl-4">
          {group.items.map((log) => (
            <AuditLogRow key={log.id} log={log} />
          ))}
        </ol>
      )}
    </li>
  );
}

function TableSkeleton() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="border-t border-slate-100">
          <td className="px-4 py-3">
            <div className="h-3 w-28 rounded animate-shimmer" />
          </td>
          <td className="px-4 py-3">
            <div className="h-3 w-40 rounded animate-shimmer" />
          </td>
          <td className="px-4 py-3">
            <div className="h-3 w-20 rounded animate-shimmer" />
          </td>
          <td className="px-4 py-3">
            <div className="h-3 w-16 rounded animate-shimmer" />
          </td>
          <td className="px-4 py-3">
            <div className="h-4 w-16 rounded-full animate-shimmer" />
          </td>
          <td className="px-4 py-3">
            <div className="h-3 w-16 rounded animate-shimmer" />
          </td>
          <td className="px-4 py-3">
            <div className="h-3 w-12 rounded animate-shimmer ml-auto" />
          </td>
        </tr>
      ))}
    </>
  );
}

function DetailSkeleton() {
  return (
    <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="space-y-2">
          <div className="h-4 w-40 rounded animate-shimmer" />
          <div className="h-3 w-56 rounded animate-shimmer" />
        </div>
        <div className="h-5 w-20 rounded-full animate-shimmer" />
      </div>
      <div className="space-y-2.5">
        {[70, 55, 62, 40].map((w, i) => (
          <div key={i} className="h-3 rounded animate-shimmer" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}

export default function SolMonitoringTab({ onBusyChange, active }) {
  const [status, setStatus] = useState("");
  const [operation, setOperation] = useState("");
  const [connectorType, setConnectorType] = useState("");
  const [consumer, setConsumer] = useState("");
  const [page, setPage] = useState(1);
  const [runs, setRuns] = useState([]);
  const [total, setTotal] = useState(0);
  // Starts false, not true — this tab is always mounted (keep-alive tabs),
  // but its fetch is guarded by `active` below, so a `true` initial value
  // was never actually cleared until the tab was first visited. That made
  // this tab report itself as "busy" to the parent (the small spinner badge
  // on its tab button) from the moment SolPlatform mounted, even while
  // sitting untouched on a different tab.
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [selectedLoading, setSelectedLoading] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState(() => new Set());

  useEffect(() => onBusyChange?.(loading || selectedLoading), [loading, selectedLoading, onBusyChange]);

  function refresh() {
    setLoading(true);
    api
      .listSolRuns({ status, operation, connectorType, consumer, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE })
      .then((data) => {
        setRuns(data.runs);
        setTotal(data.meta.total);
      })
      .finally(() => setLoading(false));
  }

  // Tabs stay mounted independently (SolPlatform.jsx) — without gating on
  // `active`, switching away and back showed whatever was fetched last,
  // since none of the other dependencies change just from switching tabs.
  useEffect(() => {
    if (!active) return;
    refresh();
  }, [status, operation, connectorType, consumer, page, active]);

  function viewRun(correlationId) {
    setSelectedLoading(true);
    setSelected(null);
    setExpandedGroups(new Set());
    api
      .getSolRunByCorrelation(correlationId)
      .then((data) => setSelected(data.run))
      .finally(() => setSelectedLoading(false));
  }

  function toggleGroup(key) {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const auditGroups = selected ? groupAuditLogs(selected.auditLogs) : [];

  return (
    <div>
      <p className="text-sm text-slate-500 mb-4">
        Every ingestion and projection run, read straight from IngestionRun/AuditLog — not console output.
      </p>

      <div className="flex flex-wrap gap-3 mb-4">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          <option value="SUCCESS">SUCCESS</option>
          <option value="PARTIAL_FAILURE">PARTIAL_FAILURE</option>
          <option value="FAILED">FAILED</option>
          <option value="RUNNING">RUNNING</option>
        </select>
        <input
          placeholder="Filter by operation (e.g. eri, proj)"
          value={operation}
          onChange={(e) => {
            setOperation(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm w-72"
        />
        <input
          placeholder="Filter by connector type (e.g. eri, res)"
          value={connectorType}
          onChange={(e) => {
            setConnectorType(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm w-64"
        />
        <input
          placeholder="Filter by consumer (e.g. solmar)"
          value={consumer}
          onChange={(e) => {
            setConsumer(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm w-56"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-sm min-w-[820px]">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="px-4 py-2 font-medium">Started</th>
              <th className="px-4 py-2 font-medium">Operation</th>
              <th className="px-4 py-2 font-medium">Connector</th>
              <th className="px-4 py-2 font-medium">Consumer</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Records</th>
              <th className="px-4 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {loading && <TableSkeleton />}
            {!loading && runs.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                  No runs match these filters.
                </td>
              </tr>
            )}
            {!loading &&
              runs.map((r) => (
                <tr key={r.id} className="border-t border-slate-100">
                  <td className="px-4 py-2 text-slate-500 whitespace-nowrap">
                    {new Date(r.startedAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-2 font-mono text-xs">{r.operation}</td>
                  <td className="px-4 py-2 text-slate-600">
                    {r.connector.type}/{r.connector.role}
                  </td>
                  <td className="px-4 py-2 text-slate-600">
                    {r.consumer ? r.consumer.name : <span className="text-slate-400">— internal —</span>}
                  </td>
                  <td className="px-4 py-2">
                    <StatusPill status={r.status} />
                  </td>
                  <td className="px-4 py-2 text-slate-500 whitespace-nowrap">
                    {r.recordsUpserted}/{r.recordsFetched}
                    {r.recordsFailed > 0 ? ` (${r.recordsFailed} failed)` : ""}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button onClick={() => viewRun(r.correlationId)} className="text-sky-600 text-xs font-medium hover:underline">
                      View trail
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />

      {selectedLoading && <DetailSkeleton />}

      {!selectedLoading && selected && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="font-semibold text-slate-800">{selected.operation}</p>
              <p className="text-xs font-mono text-slate-400">{selected.correlationId}</p>
            </div>
            <StatusPill status={selected.status} />
          </div>

          <ol className="space-y-2 mb-4">
            {auditGroups.map((group) => (
              <AuditLogGroup
                key={group.key}
                group={group}
                expanded={expandedGroups.has(group.key)}
                onToggle={() => toggleGroup(group.key)}
              />
            ))}
          </ol>

          <JsonPanel title="Raw run + audit trail" value={selected} />
        </div>
      )}
    </div>
  );
}
