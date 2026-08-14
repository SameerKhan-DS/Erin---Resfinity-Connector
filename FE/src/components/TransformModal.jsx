import { useEffect, useMemo } from "react";
import TransformPanels from "./TransformPanels.jsx";

export default function TransformModal({ record, onRunTransformation, onPush, onClose }) {
  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const villaCount = record.rawResponse?.contentDocumentsAndAggregations?.documents?.length ?? 0;
  // Stringifying a 200-villa response is not free — memoize so it only
  // happens once per record, not on every re-render.
  const erinJson = useMemo(() => JSON.stringify(record.rawResponse, null, 2), [record]);
  const canonicalJson = useMemo(() => JSON.stringify(record.canonical, null, 2), [record]);

  const recordLabel = (
    <>
      <span className="text-slate-400 mr-1.5">Record</span>
      <span className="font-medium text-slate-700">{new Date(record.createdAt).toLocaleString()}</span>
      <span className="text-slate-300 mx-2">·</span>
      <span className="text-slate-500">{villaCount} villas</span>
    </>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 sm:p-8"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-6xl rounded-2xl bg-slate-50 shadow-2xl overflow-hidden my-auto">
        <TransformPanels
          recordLabel={recordLabel}
          erinJson={erinJson}
          canonicalJson={canonicalJson}
          initialXml={record.convertedXml}
          onRunTransformation={onRunTransformation}
          onPush={onPush}
          onClose={onClose}
        />
      </div>
    </div>
  );
}
