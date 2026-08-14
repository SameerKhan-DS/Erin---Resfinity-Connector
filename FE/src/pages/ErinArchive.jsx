import { lazy, Suspense, useEffect, useState } from "react";
import Topbar from "../layout/Topbar.jsx";
import { SpinnerIcon } from "../components/icons.jsx";
import { api } from "../lib/api.js";

// Code-split: the modal pulls in CodeBlock's tokenizer + a lot of markup that
// most visits to this page never need, so it ships as its own chunk fetched
// only when a record is actually opened.
const TransformModal = lazy(() => import("../components/TransformModal.jsx"));

const statusStyles = {
  raw: "bg-amber-100 text-amber-700",
  converted: "bg-sky-100 text-sky-700",
};

function formatBytes(bytes) {
  if (bytes == null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ModalLoadingOverlay() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60">
      <div className="flex items-center gap-3 rounded-xl bg-white px-5 py-4 shadow-xl text-sm text-slate-600">
        <SpinnerIcon width={18} height={18} className="animate-spin text-sky-500" />
        Loading transformation view...
      </div>
    </div>
  );
}

export default function ErinArchive() {
  const [records, setRecords] = useState([]);
  const [modalRecord, setModalRecord] = useState(null);
  const [openingId, setOpeningId] = useState(null);

  function refreshList() {
    api.listErinArchive().then(setRecords);
  }

  useEffect(refreshList, []);

  async function openView(id) {
    setOpeningId(id);
    try {
      const detail = await api.getErinArchiveRecord(id);
      setModalRecord(detail);
    } finally {
      setOpeningId(null);
    }
  }

  async function runTransformation() {
    const updated = await api.convertErinRecord(modalRecord.id);
    refreshList();
    return updated.convertedXml;
  }

  return (
    <div>
      <Topbar
        title="Erin Response Archive"
        subtitle="Every raw Erin response is saved automatically. Open a record to walk through the full ERIN → Canonical → Resfinity transformation."
      />

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden mb-4">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="px-4 py-2 font-medium">Captured</th>
              <th className="px-4 py-2 font-medium">Operation</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Size</th>
              <th className="px-4 py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-4 py-2 text-slate-500">{new Date(r.createdAt).toLocaleString()}</td>
                <td className="px-4 py-2">{r.operation}</td>
                <td className="px-4 py-2">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusStyles[r.status]}`}>
                    {r.status}
                  </span>
                </td>
                <td
                  className="px-4 py-2 text-slate-500"
                  title={r.convertedSizeBytes ? `Converted XML: ${formatBytes(r.convertedSizeBytes)}` : undefined}
                >
                  {formatBytes(r.rawSizeBytes)}
                </td>
                <td className="px-4 py-2 text-right">
                  <button
                    className="inline-flex items-center gap-1.5 text-sky-600 text-xs font-medium disabled:text-slate-400"
                    disabled={openingId === r.id}
                    onClick={() => openView(r.id)}
                  >
                    {openingId === r.id && <SpinnerIcon width={11} height={11} className="animate-spin" />}
                    {openingId === r.id ? "Loading..." : "View"}
                  </button>
                </td>
              </tr>
            ))}
            {records.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  No archived responses yet — run a search first.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalRecord && (
        <Suspense fallback={<ModalLoadingOverlay />}>
          <TransformModal
            record={modalRecord}
            onRunTransformation={runTransformation}
            onPush={() => api.pushErinRecord(modalRecord.id)}
            onClose={() => setModalRecord(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
