import { useEffect, useState } from "react";
import InfoTooltip from "./InfoTooltip.jsx";
import JsonPanel from "./JsonPanel.jsx";
import { ArchiveIcon, CogIcon, GridIcon, CheckBadgeIcon, ChevronDownIcon } from "./icons.jsx";
import { buildResfinityUnifiedXml } from "../lib/resfinityXml.js";

const STAGE_ICON = { raw: ArchiveIcon, canonical: CogIcon, aggregated: GridIcon, unified: CheckBadgeIcon };

// Default to the Erin connector's raw response stage; fall back to whichever
// connector actually responded if Erin isn't one of them (e.g. disabled).
function defaultActiveKey(result) {
  const connectors = result?.pipeline?.connectors ?? [];
  const erin = connectors.find((c) => c.connectorId === "erin");
  const target = erin ?? connectors[0];
  return target ? `raw-${target.connectorId}` : null;
}

export default function PipelineFlow({ result }) {
  const [activeKey, setActiveKey] = useState(() => defaultActiveKey(result));
  const [collapsed, setCollapsed] = useState(true);

  // Every new search should reset Data Flow back to collapsed (the new
  // Transform section above it is the default-open view now) with the
  // Erin stage pre-selected for whenever it's expanded.
  useEffect(() => {
    setActiveKey(defaultActiveKey(result));
    setCollapsed(true);
  }, [result]);

  const stages = [
    ...result.pipeline.connectors.map((c) => ({
      key: `raw-${c.connectorId}`,
      type: "raw",
      title: `${c.label} Response`,
      badge: c.format.toUpperCase(),
      info: `Raw ${c.format.toUpperCase()} response exactly as returned by the ${c.label}, before any transformation.`,
      value: c.raw,
    })),
    {
      key: "canonical",
      type: "canonical",
      title: "Canonical Model",
      badge: "JSON",
      info: "Every connector's raw response normalized into one shared hotel/room shape, so different supplier formats become directly comparable.",
      value: result.pipeline.connectors.map((c) => ({ connector: c.label, ...c.canonical })),
    },
    {
      key: "aggregated",
      type: "aggregated",
      title: "Aggregated Result",
      badge: "JSON",
      info: "Canonical results from every connector merged, deduped by hotel + room + board, with the cheapest supplier picked as the headline price.",
      value: result.pipeline.aggregated,
    },
    {
      key: "unified",
      type: "unified",
      title: "Unified Response",
      badge: "XML",
      info: "The final aggregated result serialized in Resfinity's real Hotel Api (Xml) shopping-response shape (response/transaction/segment), ready for a future push.",
      value: buildResfinityUnifiedXml(result),
    },
  ];

  const active = stages.find((s) => s.key === activeKey) ?? null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 mb-6">
      <button
        onClick={() => setCollapsed((v) => !v)}
        className="flex items-center justify-between w-full mb-0 group"
        aria-expanded={!collapsed}
      >
        <h2 className="font-semibold text-slate-800">Data Flow</h2>
        <span className="flex items-center gap-2 text-xs text-slate-400 group-hover:text-slate-600 transition-colors">
          {collapsed ? "Show" : "Click a stage to inspect it · Hide"}
          <ChevronDownIcon
            width={16}
            height={16}
            className={`transition-transform duration-200 ${collapsed ? "-rotate-90" : ""}`}
          />
        </span>
      </button>

      {!collapsed && (
        <>
          <div className="flex items-center gap-1.5 overflow-x-auto scroll-smooth snap-x snap-proximity mt-4 -mx-1 px-1 pb-1">
            {stages.map((stage, i) => {
              const Icon = STAGE_ICON[stage.type];
              const isActive = stage.key === activeKey;
              return (
                <div key={stage.key} className="flex items-center gap-1.5 shrink-0 snap-start">
                  <button
                    onClick={() => setActiveKey(isActive ? null : stage.key)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${isActive
                        ? "border-sky-400 bg-sky-50 text-sky-700"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:border-sky-300 hover:bg-sky-50/50"
                      }`}
                  >
                    <Icon width={15} height={15} className="shrink-0" />
                    {stage.title}
                    <InfoTooltip text={stage.info} />
                  </button>
                  {i < stages.length - 1 && <span className="text-slate-300 shrink-0">→</span>}
                </div>
              );
            })}
          </div>

          {active && (
            <div className="mt-4">
              <JsonPanel title={active.title} badge={active.badge} value={active.value} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
