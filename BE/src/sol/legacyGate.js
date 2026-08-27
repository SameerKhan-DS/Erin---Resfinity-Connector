// Kill switch for the pre-SOL app's own API surface (search/booking/logs/
// legacy admin/erin-archive) — controlled by ENABLE_LEGACY_APP. Deliberately
// a BE env var checked server-side, not just a hidden FE toggle: hiding the
// Sidebar's "Show legacy app" section is UX, not protection — a direct URL
// (FE) or a direct curl (API) would still reach it without this. 404, not
// 403 — a fully disabled feature should look like it doesn't exist, not
// like a locked door confirming it does.
//
// Defaults ENABLED (unset or anything other than the literal string "false")
// — the safer non-breaking default for any existing setup that hasn't set
// this var at all.
export function requireLegacyEnabled(req, res, next) {
  if (process.env.ENABLE_LEGACY_APP === "false") {
    return res.status(404).json({ message: "Not found" });
  }
  next();
}
