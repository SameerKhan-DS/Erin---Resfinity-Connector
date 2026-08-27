import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import JsonPanel from "./JsonPanel.jsx";
import JsonPanelSkeleton from "./JsonPanelSkeleton.jsx";
import { PlayIcon } from "./icons.jsx";

const OPERATIONS = [
  { value: "search", label: "Search (bulk ingest)" },
  { value: "detail_pricing", label: "Detail Pricing (enrich one property)" },
  { value: "blackout_dates", label: "Blackout Dates (enrich one property)" },
];

const DEFAULTS = {
  search: { checkIn: "2026-09-15", checkOut: "2026-09-22", guests: 2 },
  detail_pricing: { stockItemId: "", checkIn: "2026-09-19", duration: 7, adults: 2 },
  blackout_dates: { stockItemId: "" },
};

function Field({ label, type = "text", value, onChange, placeholder, required = true, min }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-500 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        required={required}
        min={min}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
      />
    </div>
  );
}

// `onBusyChange` reports this tab's in-flight state up to SolPlatform, which
// keeps all three tabs mounted (not torn down on switch — see SolPlatform.jsx)
// so a request keeps running and its result is still there when you switch
// back, and shows a small indicator on the tab button while you're elsewhere.
export default function SolIngestionTab({ onBusyChange, active }) {
  const [sources, setSources] = useState([]);
  const [sourcesLoading, setSourcesLoading] = useState(true);
  const [connectorType, setConnectorType] = useState("");
  const [operation, setOperation] = useState("search");
  const [params, setParams] = useState(DEFAULTS.search);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => onBusyChange?.(loading), [loading, onBusyChange]);

  // Real, DB-driven source list — not a hardcoded "erin" string. Only ERIN
  // has actual working ingestion code today (erinOperations.js is
  // deliberately ERIN-specific — see its own comment), so this shows exactly
  // one option right now, but it's the same registry the Connectors tab
  // manages, and it'll show a second option the moment a real second source
  // connector's ingestion code exists, with zero FE changes needed here.
  //
  // Refetched every time this tab becomes active (not just once on mount) —
  // tabs stay mounted independently now (see SolPlatform.jsx), so without
  // this, toggling a connector in the Connectors tab and switching back here
  // would still show the stale list from whenever this tab first loaded.
  useEffect(() => {
    if (!active) return;
    setSourcesLoading(true);
    api
      .listSolConnectors({ role: "SOURCE" })
      .then((data) => {
        setSources(data.connectors);
        setConnectorType((prev) => (data.connectors.some((c) => c.type === prev) ? prev : data.connectors[0]?.type ?? ""));
      })
      .finally(() => setSourcesLoading(false));
  }, [active]);

  const selectedConnector = sources.find((c) => c.type === connectorType);
  const connectorDisabled = selectedConnector && !selectedConnector.enabled;

  function selectOperation(op) {
    setOperation(op);
    setParams(DEFAULTS[op]);
    setResult(null);
    setError(null);
  }

  function updateParam(key, value) {
    setParams((p) => ({ ...p, [key]: value }));
  }

  // The `required`/`type="number"`/`min="1"` attributes on the fields below
  // handle most of this natively (the browser blocks submission on its
  // own) — this covers what those can't express: a relationship between
  // two fields, not a single field's own shape.
  function validationError() {
    if (operation === "search" && params.checkOut <= params.checkIn) {
      return "Check-out must be after check-in.";
    }
    return null;
  }

  async function submit(e) {
    e.preventDefault();
    const validationMessage = validationError();
    if (validationMessage) {
      setError(validationMessage);
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const { run } = await api.triggerSolIngestion({ connectorType, operation, params });
      setResult(run);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="text-sm text-slate-500 mb-4">
        Triggers a real source-connector ingestion run through SOL Core — the same pipeline verified in Phases 1-3,
        now reachable without curl.
      </p>

      <form onSubmit={submit} className="rounded-xl border border-slate-200 bg-white p-5 max-w-xl space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Source {sourcesLoading && <span className="text-slate-400 font-normal">(refreshing...)</span>}
          </label>
          <select
            value={connectorType}
            onChange={(e) => setConnectorType(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {sources.length === 0 && <option value="">No source connectors registered</option>}
            {sources.map((c) => (
              <option key={c.id} value={c.type}>
                {c.label} {c.enabled ? "" : "(disabled)"}
              </option>
            ))}
          </select>
          {connectorDisabled && (
            <p className="text-xs text-amber-600 mt-1">
              This connector is disabled — enable it in the Connectors tab first.
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Operation</label>
          <select
            value={operation}
            onChange={(e) => selectOperation(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {OPERATIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {operation === "search" && (
          <>
            <Field label="Check-in" type="date" value={params.checkIn} onChange={(v) => updateParam("checkIn", v)} />
            <Field
              label="Check-out"
              type="date"
              value={params.checkOut}
              onChange={(v) => updateParam("checkOut", v)}
            />
            <Field
              label="Guests (optional — defaults to 1)"
              type="number"
              min="1"
              required={false}
              value={params.guests ?? ""}
              onChange={(v) => updateParam("guests", v === "" ? undefined : Number(v))}
            />
          </>
        )}

        {operation === "detail_pricing" && (
          <>
            <Field
              label="Stock Item ID"
              type="number"
              min="1"
              value={params.stockItemId}
              onChange={(v) => updateParam("stockItemId", v)}
              placeholder="e.g. 53758 — get one from a search result below"
            />
            <Field label="Check-in" type="date" value={params.checkIn} onChange={(v) => updateParam("checkIn", v)} />
            <Field
              label="Duration (nights)"
              type="number"
              min="1"
              value={params.duration}
              onChange={(v) => updateParam("duration", Number(v))}
            />
            <Field
              label="Adults (optional — defaults to 2)"
              type="number"
              min="1"
              required={false}
              value={params.adults ?? ""}
              onChange={(v) => updateParam("adults", v === "" ? undefined : Number(v))}
            />
          </>
        )}

        {operation === "blackout_dates" && (
          <Field
            label="Stock Item ID"
            type="number"
            min="1"
            value={params.stockItemId}
            onChange={(v) => updateParam("stockItemId", v)}
            placeholder="e.g. 53758 — get one from a search result below"
          />
        )}

        <button
          type="submit"
          disabled={loading || !connectorType || connectorDisabled}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-600 text-white text-sm font-medium px-4 py-2 disabled:opacity-50"
        >
          <PlayIcon width={14} height={14} />
          {loading ? "Running..." : "Run ingestion"}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-red-600 max-w-xl">{error}</p>}

      {loading && (
        <div className="mt-4 max-w-xl">
          <JsonPanelSkeleton lines={8} />
        </div>
      )}

      {!loading && result && (
        <div className="mt-4 max-w-xl">
          <JsonPanel title="IngestionRun result" badge={result.status} value={result} />
        </div>
      )}
    </div>
  );
}
