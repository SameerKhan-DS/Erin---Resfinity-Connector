import { useEffect, useState } from "react";
import { CloseIcon, CheckBadgeIcon } from "./icons.jsx";

// Shown exactly once, right after create/rotate — the backend never returns
// the plaintext secret again after this response, so this modal is the only
// chance to copy it. Same pattern Stripe/GitHub/AWS use for API keys.
export default function SecretRevealModal({ consumerName, clientId, clientSecret, onClose }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${clientId}:${clientSecret}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can fail (permissions, insecure context) — the
      // values are still visible and selectable on screen either way.
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="font-semibold text-slate-800">Credentials for {consumerName}</h2>
            <p className="text-sm text-amber-600 mt-1">
              This secret is shown once and cannot be retrieved again — copy it now.
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 shrink-0">
            <CloseIcon width={18} height={18} />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Client ID</label>
            <code className="block rounded-lg bg-slate-100 px-3 py-2 text-sm break-all">{clientId}</code>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Client Secret</label>
            <code className="block rounded-lg bg-slate-900 text-emerald-300 px-3 py-2 text-sm break-all">
              {clientSecret}
            </code>
          </div>
        </div>

        <div className="flex items-center justify-between mt-5">
          <button onClick={copy} className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-600 hover:text-sky-700">
            <CheckBadgeIcon width={14} height={14} />
            {copied ? "Copied!" : "Copy clientId:secret"}
          </button>
          <button onClick={onClose} className="rounded-lg bg-sky-600 text-white text-sm font-medium px-4 py-2">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
