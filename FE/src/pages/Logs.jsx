import { useEffect, useState } from "react";
import Topbar from "../layout/Topbar.jsx";
import { api } from "../lib/api.js";
import { displayConnectorId } from "../lib/connectorDisplay.js";

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  function refresh() {
    setLoading(true);
    api.listLogs().then(setLogs).finally(() => setLoading(false));
  }

  useEffect(refresh, []);

  return (
    <div>
      <Topbar title="Logs" subtitle="Recent connector calls" />

      <div className="mb-4">
        <button
          className="rounded-lg border border-slate-300 text-sm font-medium px-4 py-2"
          onClick={refresh}
        >
          Refresh
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="px-4 py-2 font-medium">Time</th>
              <th className="px-4 py-2 font-medium">Connector</th>
              <th className="px-4 py-2 font-medium">Operation</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Duration</th>
            </tr>
          </thead>
          <tbody>
            {!loading && logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  No calls logged yet — run a search first.
                </td>
              </tr>
            )}
            {logs.map((log) => (
              <tr key={log.id} className="border-t border-slate-100">
                <td className="px-4 py-2 text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</td>
                <td className="px-4 py-2 font-medium text-slate-800">{displayConnectorId(log.connectorId)}</td>
                <td className="px-4 py-2">{log.operation}</td>
                <td className="px-4 py-2">
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      log.status === "success" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                    }`}
                  >
                    {log.status}
                  </span>
                </td>
                <td className="px-4 py-2 text-slate-500">{log.ms} ms</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
