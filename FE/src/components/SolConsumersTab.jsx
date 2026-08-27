import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import Toggle from "./Toggle.jsx";
import SecretRevealModal from "./SecretRevealModal.jsx";

// Matches SolProjectionTab's format dropdown — hardcoded here for the same
// reason it is there: no public endpoint exposes the format registry, and
// two known values isn't worth adding one for.
const FORMATS = ["canonical", "resfinity"];

function ConsumerCard({ consumer, onToggle, onChangeFormat, onRotate }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-slate-800">{consumer.name}</p>
          <code className="inline-block mt-1 text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
            {consumer.clientId}
          </code>
        </div>
        <Toggle checked={consumer.enabled} onChange={(enabled) => onToggle(consumer.id, enabled)} />
      </div>

      <div className="mt-3 flex items-center gap-2">
        <label className="text-xs text-slate-500">Default format</label>
        <select
          value={consumer.defaultFormat}
          onChange={(e) => onChangeFormat(consumer.id, e.target.value)}
          className="text-xs rounded border border-slate-300 px-2 py-1"
        >
          {FORMATS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </div>

      <p className="text-xs text-slate-400 mt-3">
        {consumer.lastUsedAt ? `Last used ${new Date(consumer.lastUsedAt).toLocaleString()}` : "Never used yet"}
      </p>

      <button onClick={() => onRotate(consumer)} className="mt-3 text-xs font-medium text-amber-600 hover:underline">
        Rotate secret
      </button>
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="h-4 w-24 rounded animate-shimmer" />
          <div className="h-3 w-32 rounded animate-shimmer" />
        </div>
        <div className="h-7 w-12 rounded-full animate-shimmer" />
      </div>
      <div className="h-3 w-28 rounded animate-shimmer mt-4" />
      <div className="h-3 w-36 rounded animate-shimmer mt-3" />
    </div>
  );
}

export default function SolConsumersTab({ onBusyChange }) {
  const [consumers, setConsumers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reveal, setReveal] = useState(null); // { name, clientId, clientSecret }
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newFormat, setNewFormat] = useState("canonical");
  const [error, setError] = useState(null);

  useEffect(() => onBusyChange?.(loading), [loading, onBusyChange]);

  function refresh() {
    setLoading(true);
    api
      .listSolConsumers()
      .then((data) => setConsumers(data.consumers))
      .finally(() => setLoading(false));
  }

  useEffect(refresh, []);

  async function toggle(id, enabled) {
    await api.updateSolConsumer(id, { enabled });
    refresh();
  }

  async function changeFormat(id, defaultFormat) {
    await api.updateSolConsumer(id, { defaultFormat });
    refresh();
  }

  async function rotate(consumer) {
    // Rotating overwrites the stored hash immediately, no grace period — the
    // consumer's CURRENT secret stops working the instant this lands. One
    // click with no confirmation was a real risk (raised directly): nothing
    // else in the UI distinguishes a production consumer from a test one.
    const confirmed = window.confirm(
      `Rotate the secret for "${consumer.name}"?\n\nTheir current secret will stop working immediately — anyone still using it (a real integration, or Sandbox mode) will be locked out until you give them the new one.`
    );
    if (!confirmed) return;
    const { clientSecret } = await api.rotateSolConsumerSecret(consumer.id);
    setReveal({ name: consumer.name, clientId: consumer.clientId, clientSecret });
    refresh();
  }

  async function create(e) {
    e.preventDefault();
    setError(null);

    const trimmedName = newName.trim();
    if (!trimmedName) {
      setError("Name is required");
      return;
    }
    // Fast client-side feedback against the list already in hand — the BE
    // enforces this for real (case-insensitive check + a DB constraint as a
    // backstop for races), this just avoids a round trip for the common case.
    if (consumers.some((c) => c.name.toLowerCase() === trimmedName.toLowerCase())) {
      setError(`A consumer named "${trimmedName}" already exists`);
      return;
    }

    try {
      const { consumer, clientSecret } = await api.createSolConsumer({ name: trimmedName, defaultFormat: newFormat });
      setReveal({ name: consumer.name, clientId: consumer.clientId, clientSecret });
      setNewName("");
      setCreating(false);
      refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <p className="text-sm text-slate-500 mb-4 max-w-2xl">
        Real external consumer identities — client ID + secret, authenticated via HTTP Basic Auth on{" "}
        <code className="text-xs">/api/consumers/properties</code>. Separate from the Connectors tab, which manages
        format/source enablement, not credentials.
      </p>

      <div className="flex justify-end mb-4">
        <button
          onClick={() => setCreating((v) => !v)}
          className="rounded-lg bg-sky-600 text-white text-sm font-medium px-4 py-2"
        >
          {creating ? "Cancel" : "+ New consumer"}
        </button>
      </div>

      {creating && (
        <form onSubmit={create} className="rounded-xl border border-slate-200 bg-white p-5 max-w-md mb-6 space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Name</label>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Snowflake"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Default format</label>
            <select
              value={newFormat}
              onChange={(e) => setNewFormat(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button type="submit" className="rounded-lg bg-sky-600 text-white text-sm font-medium px-4 py-2">
            Create
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl">
        {loading && (
          <>
            <CardSkeleton />
            <CardSkeleton />
          </>
        )}
        {!loading &&
          consumers.map((c) => (
            <ConsumerCard key={c.id} consumer={c} onToggle={toggle} onChangeFormat={changeFormat} onRotate={rotate} />
          ))}
        {!loading && consumers.length === 0 && (
          <p className="text-sm text-slate-400 col-span-2">No consumers registered yet.</p>
        )}
      </div>

      {reveal && (
        <SecretRevealModal
          consumerName={reveal.name}
          clientId={reveal.clientId}
          clientSecret={reveal.clientSecret}
          onClose={() => setReveal(null)}
        />
      )}
    </div>
  );
}
