import { Fragment, useEffect, useState } from "react";
import Topbar from "../layout/Topbar.jsx";
import JsonPanel from "../components/JsonPanel.jsx";
import { api } from "../lib/api.js";

const statusStyles = {
  raw: "bg-amber-100 text-amber-700",
  converted: "bg-sky-100 text-sky-700",
};

/**
 * Shared archive/convert-to-XML UI for any archiving-enabled connector (Erin,
 * TTS, ...). Parameterized by connectorId so a new connector only needs a
 * route entry (App.jsx) + sidebar link, not a new page.
 */
export default function ConnectorArchive({ connectorId, label, targetFormatLabel }) {
  const [records, setRecords] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pushMessage, setPushMessage] = useState(null);

  function refreshList() {
    api.listArchive(connectorId).then(setRecords);
  }

  useEffect(refreshList, [connectorId]);

  async function toggleExpand(id) {
    if (expandedId === id) {
      setExpandedId(null);
      setDetail(null);
      return;
    }
    setExpandedId(id);
    setDetail(await api.getArchiveRecord(connectorId, id));
  }

  async function convert(id) {
    setBusy(true);
    try {
      const updated = await api.convertArchiveRecord(connectorId, id);
      setDetail(updated);
      refreshList();
    } finally {
      setBusy(false);
    }
  }

  async function push(id) {
    try {
      await api.pushArchiveRecord(connectorId, id);
    } catch (err) {
      setPushMessage(err.message);
    }
  }

  return (
    <div>
      <Topbar
        title={`${label} Response Archive`}
        subtitle={`Every raw ${label} response is saved automatically. Convert it to ${targetFormatLabel}, ready for a future push.`}
      />

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden mb-4">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="px-4 py-2 font-medium">Captured</th>
              <th className="px-4 py-2 font-medium">Operation</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <Fragment key={r.id}>
                <tr className="border-t border-slate-100">
                  <td className="px-4 py-2 text-slate-500">{new Date(r.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-2">{r.operation}</td>
                  <td className="px-4 py-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusStyles[r.status]}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button type="button" className="text-sky-600 text-xs font-medium" onClick={() => toggleExpand(r.id)}>
                      {expandedId === r.id ? "Hide" : "View"}
                    </button>
                  </td>
                </tr>
                {expandedId === r.id && detail && (
                  <tr>
                    <td colSpan={4} className="px-4 py-4 bg-slate-50">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-3">
                        <JsonPanel title={`Raw ${label} Response`} badge="JSON" value={detail.rawResponse} />
                        <JsonPanel
                          title={`Converted (${targetFormatLabel})`}
                          badge="XML"
                          value={detail.convertedXml ?? "Not converted yet"}
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          className="rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2"
                          onClick={() => convert(r.id)}
                        >
                          {busy ? "Converting..." : `Convert to ${targetFormatLabel}`}
                        </button>
                        <button
                          type="button"
                          disabled
                          title="Pushing to Resfinity is a future integration"
                          className="rounded-lg border border-slate-300 text-slate-400 text-sm font-medium px-4 py-2 cursor-not-allowed"
                          onClick={() => push(r.id)}
                        >
                          Push to Resfinity (coming soon)
                        </button>
                      </div>
                      {pushMessage && <p className="text-xs text-slate-400 mt-2">{pushMessage}</p>}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {records.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                  No archived responses yet — run a search first.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
