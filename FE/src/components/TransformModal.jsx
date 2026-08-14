import { useEffect, useMemo, useState } from "react";
import CodeBlock from "./CodeBlock.jsx";
import {
  ArchiveIcon,
  DatabaseIcon,
  ShareIcon,
  CodeIcon,
  ShieldCheckIcon,
  RocketIcon,
  CloseIcon,
  PlayIcon,
  RefreshIcon,
  SpinnerIcon,
} from "./icons.jsx";

const PANEL_META = {
  erin: { icon: DatabaseIcon, badge: "Source", badgeCls: "bg-emerald-100 text-emerald-700", ring: "border-emerald-200", iconBg: "bg-emerald-500" },
  canonical: { icon: ShareIcon, badge: "Intermediate", badgeCls: "bg-sky-100 text-sky-700", ring: "border-sky-200", iconBg: "bg-sky-500" },
  resfinity: { icon: CodeIcon, badge: "Target", badgeCls: "bg-violet-100 text-violet-700", ring: "border-violet-200", iconBg: "bg-violet-500" },
};

function Panel({ type, title, subtitle, code, language, loading }) {
  const meta = PANEL_META[type];
  const Icon = meta.icon;
  return (
    <div className={`rounded-xl border ${meta.ring} bg-white flex flex-col overflow-hidden`}>
      <div className="flex items-center justify-between gap-2 p-4 pb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`h-9 w-9 rounded-lg ${meta.iconBg} text-white flex items-center justify-center shrink-0`}>
            <Icon width={17} height={17} />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-800 text-sm truncate">{title}</p>
            <p className="text-xs text-slate-500 truncate">{subtitle}</p>
          </div>
        </div>
        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${meta.badgeCls}`}>
          {meta.badge}
        </span>
      </div>
      <div className="px-4 pb-4 flex-1">
        {loading ? (
          <div className="h-full min-h-[180px] rounded-lg border border-slate-200 bg-slate-50 flex flex-col items-center justify-center gap-2 text-sm text-slate-500">
            <SpinnerIcon width={20} height={20} className="animate-spin text-slate-400" />
            Generating XML...
          </div>
        ) : code ? (
          <CodeBlock code={code} language={language} />
        ) : (
          <div className="h-full min-h-[180px] rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-sm text-slate-400">
            Not generated yet
          </div>
        )}
      </div>
    </div>
  );
}

function Feature({ icon: Icon, tone, title, desc }) {
  const toneCls = { emerald: "bg-emerald-100 text-emerald-600", sky: "bg-sky-100 text-sky-600", violet: "bg-violet-100 text-violet-600" }[tone];
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <div className={`h-9 w-9 rounded-lg ${toneCls} flex items-center justify-center shrink-0`}>
        <Icon width={16} height={16} />
      </div>
      <div className="min-w-0">
        <p className="font-medium text-slate-800 text-sm">{title}</p>
        <p className="text-xs text-slate-500">{desc}</p>
      </div>
    </div>
  );
}

export default function TransformModal({ record, onRunTransformation, onPush, onClose }) {
  const [convertedXml, setConvertedXml] = useState(record.convertedXml ?? null);
  const [running, setRunning] = useState(false);
  const [pushMessage, setPushMessage] = useState(null);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function runTransformation() {
    setRunning(true);
    try {
      const xml = await onRunTransformation();
      setConvertedXml(xml);
    } finally {
      setRunning(false);
    }
  }

  async function push() {
    try {
      await onPush();
    } catch (err) {
      setPushMessage(err.message);
    }
  }

  const villaCount = record.rawResponse?.contentDocumentsAndAggregations?.documents?.length ?? 0;
  // Stringifying a 200-villa response is not free — memoize so it only
  // happens once per record, not on every re-render (e.g. every keystroke-
  // equivalent state change like `running` or `pushMessage`).
  const erinJson = useMemo(() => JSON.stringify(record.rawResponse, null, 2), [record]);
  const canonicalJson = useMemo(() => JSON.stringify(record.canonical, null, 2), [record]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 sm:p-8"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-6xl rounded-2xl bg-slate-50 shadow-2xl overflow-hidden my-auto">
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-11 w-11 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <ArchiveIcon width={22} height={22} />
            </div>
            <div className="min-w-0">
              <h2 className="font-semibold text-lg leading-tight truncate">ERIN → SOL → Resfinity Integration</h2>
              <p className="text-sm text-slate-300 truncate">Data transformation from ERIN JSON to canonical model to Resfinity XML</p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs font-medium px-3 py-1.5 rounded-full bg-white/10">
              Villas / Holiday Rentals
            </span>
            <button
              onClick={onClose}
              className="h-8 w-8 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors"
              aria-label="Close"
            >
              <CloseIcon width={18} height={18} />
            </button>
          </div>
        </div>

        <div className="p-6">
          <div className="flex items-start gap-3 rounded-xl border border-sky-100 bg-sky-50 text-sky-800 text-sm px-4 py-3 mb-5">
            <span className="h-5 w-5 rounded-full bg-sky-200 text-sky-700 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
              i
            </span>
            <p>
              This view demonstrates how ERIN villa data is converted into our canonical model, then into Resfinity's
              supported XML format.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 mb-5">
            <div className="text-sm">
              <span className="text-slate-400 mr-1.5">Record</span>
              <span className="font-medium text-slate-700">{new Date(record.createdAt).toLocaleString()}</span>
              <span className="text-slate-300 mx-2">·</span>
              <span className="text-slate-500">{villaCount} villas</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={runTransformation}
                disabled={running}
                className="flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 transition-colors"
              >
                {running ? (
                  <SpinnerIcon width={12} height={12} className="animate-spin" />
                ) : (
                  <PlayIcon width={12} height={12} />
                )}
                {running ? "Running..." : "Run Transformation"}
              </button>
              <button
                onClick={() => setConvertedXml(null)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 text-sm font-medium px-4 py-2 transition-colors"
              >
                <RefreshIcon width={12} height={12} />
                Reset
              </button>
              <button
                onClick={push}
                title="Pushing to Resfinity is a future integration"
                className="text-xs font-medium text-slate-400 px-2 cursor-not-allowed"
              >
                Push to Resfinity
              </button>
            </div>
          </div>
          {pushMessage && <p className="text-xs text-slate-400 -mt-3 mb-5">{pushMessage}</p>}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6 items-stretch">
            <Panel type="erin" title="ERIN Response (JSON)" subtitle="Data received from the ERIN API" code={erinJson} language="json" />
            <Panel
              type="canonical"
              title="Canonical Model (JSON)"
              subtitle="Normalized shared format"
              code={canonicalJson}
              language="json"
            />
            <Panel
              type="resfinity"
              title="Resfinity XML"
              subtitle="Transformed to Resfinity's format"
              code={convertedXml}
              language="xml"
              loading={running}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Feature icon={ShieldCheckIcon} tone="emerald" title="Clear Separation" desc="ERIN-specific data isolated via its connector" />
            <Feature icon={DatabaseIcon} tone="sky" title="Reusable Canonical Model" desc="Enables future integrations beyond Resfinity" />
            <Feature icon={RocketIcon} tone="violet" title="Resfinity Ready" desc="Generates the format Resfinity's XML API expects" />
          </div>
        </div>
      </div>
    </div>
  );
}
