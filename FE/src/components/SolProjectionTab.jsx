import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import CodeBlock from "./CodeBlock.jsx";
import JsonPanelSkeleton from "./JsonPanelSkeleton.jsx";
import { PlayIcon } from "./icons.jsx";

export default function SolProjectionTab({ onBusyChange, active }) {
  const [authMode, setAuthMode] = useState("internal"); // "internal" | "consumer"
  const [format, setFormat] = useState("canonical");
  const [location, setLocation] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [duration, setDuration] = useState("");
  const [priceDate, setPriceDate] = useState("");
  const [priceDuration, setPriceDuration] = useState("");
  const [locationGroups, setLocationGroups] = useState([]);

  const [consumers, setConsumers] = useState([]);
  const [consumerId, setConsumerId] = useState("");
  const [testSecret, setTestSecret] = useState("");
  const [rotating, setRotating] = useState(false);
  const [rotateNote, setRotateNote] = useState(null);

  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => onBusyChange?.(loading), [loading, onBusyChange]);

  // Same dropdown, same source (real ERIN destinations) as the Dashboard's
  // search form — not a separate, possibly-inconsistent list of locations.
  useEffect(() => {
    api
      .listLocations()
      .then((res) => setLocationGroups(res.destinations ?? []))
      .catch(() => {});
  }, []);

  // Refetched every time this tab becomes active — same staleness fix as
  // the Ingestion/Monitoring tabs (keep-alive tabs mean a mount-only effect
  // would go stale the moment a consumer is added/changed elsewhere).
  useEffect(() => {
    if (!active) return;
    api
      .listSolConsumers()
      .then((data) => {
        setConsumers(data.consumers);
        setConsumerId((prev) => (data.consumers.some((c) => c.id === prev) ? prev : data.consumers[0]?.id ?? ""));
      })
      .catch(() => {});
  }, [active]);

  const selectedConsumer = consumers.find((c) => c.id === consumerId);
  // The exact header api.getConsumerProperties() will send in Consumer mode
  // — shown so you can see it here instead of needing DevTools to confirm
  // the credentials are actually going out.
  const authHeaderValue =
    authMode === "consumer" && selectedConsumer && testSecret
      ? btoa(`${selectedConsumer.clientId}:${testSecret}`)
      : null;

  async function rotateAndUse() {
    if (!selectedConsumer) return;
    // Same real risk as the Consumers page's rotate button: this is testing
    // against a real Consumer record, not a sandboxed copy — rotating here
    // breaks that consumer's actual current secret immediately, same as
    // rotating from the Consumers page would.
    const confirmed = window.confirm(
      `Rotate "${selectedConsumer.name}"'s secret to test with?\n\nThis is their REAL secret, not a sandboxed copy — their current one stops working immediately for anyone else using it too.`
    );
    if (!confirmed) return;
    setRotating(true);
    setRotateNote(null);
    try {
      const { clientSecret } = await api.rotateSolConsumerSecret(selectedConsumer.id);
      setTestSecret(clientSecret);
      setRotateNote(
        `Fresh secret generated for "${selectedConsumer.name}" — this invalidates their previous secret for anyone else using it.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setRotating(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResponse(null);
    try {
      const auth =
        authMode === "consumer"
          ? { mode: "consumer", clientId: selectedConsumer?.clientId, clientSecret: testSecret }
          : { mode: "internal" };

      if (authMode === "consumer" && (!selectedConsumer || !testSecret)) {
        throw new Error('Pick a consumer and click "Rotate & use this secret" first — there\'s no other way to get a testable secret, since secrets are never retrievable after creation.');
      }
      // checkIn and duration are independent filters — "available for 7
      // nights" (any date) or "available on this date" (any duration) are
      // both legitimate on their own, not required together.

      const { contentType, body } = await api.getConsumerProperties(
        { format, location, checkIn, duration, priceDate, priceDuration },
        auth
      );
      const isJson = contentType.includes("application/json");
      setResponse({
        code: isJson ? JSON.stringify(body, null, 2) : body,
        language: isJson ? "json" : "xml",
        count: isJson ? body?.meta?.count : null,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="text-sm text-slate-500 mb-4">
        Calls the consumer projection endpoint directly — same canonical data, two shapes, both sourced only from
        Postgres, never ERIN.
      </p>

      <div className="flex gap-1 mb-4 max-w-xl rounded-lg border border-slate-200 bg-slate-50 p-1">
        <button
          type="button"
          onClick={() => setAuthMode("internal")}
          className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            authMode === "internal" ? "bg-white shadow-sm text-slate-800" : "text-slate-500"
          }`}
        >
          Internal (admin bypass)
        </button>
        <button
          type="button"
          onClick={() => setAuthMode("consumer")}
          className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            authMode === "consumer" ? "bg-white shadow-sm text-slate-800" : "text-slate-500"
          }`}
        >
          Consumer (real credentials)
        </button>
      </div>

      <form onSubmit={submit} className="rounded-xl border border-slate-200 bg-white p-5 max-w-xl space-y-4">
        {authMode === "consumer" && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 space-y-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Test as consumer</label>
              <select
                value={consumerId}
                onChange={(e) => {
                  setConsumerId(e.target.value);
                  setTestSecret("");
                  setRotateNote(null);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {consumers.length === 0 && <option value="">No consumers registered</option>}
                {consumers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.enabled ? "" : "(disabled)"}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={rotateAndUse}
              disabled={!selectedConsumer || rotating}
              className="text-xs font-medium text-sky-700 hover:underline disabled:opacity-50"
            >
              {rotating ? "Rotating..." : testSecret ? "Rotate again & use new secret" : "Rotate & use this secret to test"}
            </button>

            {rotateNote && <p className="text-xs text-amber-700">{rotateNote}</p>}
            {testSecret && (
              <>
                <p className="text-xs text-slate-500">
                  This request will authenticate as <strong>{selectedConsumer?.name}</strong> using real HTTP Basic
                  Auth — the exact path an external caller goes through, not the internal bypass.
                </p>
                <div className="rounded-lg bg-slate-900 p-2.5 space-y-1">
                  <p className="text-[10px] uppercase tracking-wide text-slate-500">Request preview</p>
                  <code className="block text-[11px] text-emerald-300 break-all">
                    Authorization: Basic {authHeaderValue}
                  </code>
                  <code className="block text-[11px] text-slate-400 break-all">
                    Decoded: {selectedConsumer?.clientId}:{testSecret}
                  </code>
                </div>
              </>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Format</label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {authMode === "consumer" && <option value="">(consumer's own default)</option>}
            <option value="canonical">canonical (JSON)</option>
            <option value="resfinity">resfinity (XML)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Location (optional)</label>
          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm cursor-pointer"
          >
            <option value="">All destinations</option>
            {locationGroups.map((group) => (
              <optgroup key={group.country} label={group.country}>
                {group.regions.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div className="rounded-lg border border-slate-200 p-3">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-semibold text-slate-600">Confirmed availability (optional)</p>
            {(checkIn || duration) && (
              <button
                type="button"
                onClick={() => {
                  setCheckIn("");
                  setDuration("");
                }}
                className="text-[11px] font-medium text-sky-700 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mb-2">
            Narrow — only matches properties with a real `Availability` row (enriched via the Ingestion tab's
            "Blackout Dates" operation). Most properties don't have this yet. Exact-date match only — "confirmed
            available" shouldn't get fuzzed to a nearby date.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Check-in</label>
              <input
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Duration, nights</label>
              <input
                type="number"
                min="1"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 p-3">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-semibold text-slate-600">Has a price quote (optional)</p>
            {(priceDate || priceDuration) && (
              <button
                type="button"
                onClick={() => {
                  setPriceDate("");
                  setPriceDuration("");
                }}
                className="text-[11px] font-medium text-sky-700 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mb-2">
            Broad — matches any property with a `Pricing` row for this date/duration (populated by every search or
            detail-pricing ingestion). This is the one to use for browsing by date. Price date matches within +/- 10
            days (same tolerance ERIN's own search uses internally) — duration still has to match exactly.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Price date</label>
              <input
                type="date"
                value={priceDate}
                onChange={(e) => setPriceDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Duration, nights</label>
              <input
                type="number"
                min="1"
                value={priceDuration}
                onChange={(e) => setPriceDuration(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-600 text-white text-sm font-medium px-4 py-2 disabled:opacity-50"
        >
          <PlayIcon width={14} height={14} />
          {loading ? "Querying..." : "Query projection"}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-red-600 max-w-xl">{error}</p>}

      {loading && (
        <div className="mt-4">
          <JsonPanelSkeleton lines={10} />
        </div>
      )}

      {!loading && response && (
        <div className="mt-4">
          {response.count != null && <p className="text-xs text-slate-400 mb-2">{response.count} properties returned</p>}
          <CodeBlock code={response.code} language={response.language} />
        </div>
      )}
    </div>
  );
}
