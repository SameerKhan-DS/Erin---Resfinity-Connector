import { useMemo } from "react";
import TransformPanels from "./TransformPanels.jsx";
import { buildResfinityUnifiedXml } from "../lib/resfinityXml.js";

/**
 * Same "ERIN → SOL → Resfinity Integration" view as the Erin Archive's
 * TransformModal, but inline on the Dashboard and fed by the live search
 * result instead of a stored archive record — reuses TransformPanels rather
 * than duplicating it.
 */
export default function TransformSection({ result }) {
  const erin = result.pipeline.connectors.find((c) => c.connectorId === "erin");
  const villaCount = erin?.raw?.contentDocumentsAndAggregations?.documents?.length ?? 0;

  const erinJson = useMemo(() => (erin ? JSON.stringify(erin.raw, null, 2) : null), [erin]);
  const canonicalJson = useMemo(() => (erin ? JSON.stringify(erin.canonical, null, 2) : null), [erin]);

  // The unified XML is already fully computable from this search's result —
  // no separate backend "convert" call needed like the archive flow — so
  // "Run Transformation" here just reveals it, matching the same UX.
  async function runTransformation() {
    return buildResfinityUnifiedXml(result);
  }

  async function push() {
    throw new Error("Pushing to Resfinity is not implemented yet — placeholder for a future push-API integration.");
  }

  const recordLabel = erin ? (
    <>
      <span className="text-slate-400 mr-1.5">This search</span>
      <span className="font-medium text-slate-700">{new Date().toLocaleString()}</span>
      <span className="text-slate-300 mx-2">·</span>
      <span className="text-slate-500">{villaCount} villas from ERIN</span>
    </>
  ) : (
    <span className="text-slate-400">ERIN connector is disabled for this search</span>
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden mb-6">
      <TransformPanels
        recordLabel={recordLabel}
        erinJson={erinJson}
        canonicalJson={canonicalJson}
        initialXml={null}
        onRunTransformation={runTransformation}
        onPush={push}
      />
    </div>
  );
}
