import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api.js";

const AdminAuthContext = createContext(null);

// Checks the real session on load (GET /auth/me), not just "does a cookie
// exist" — the cookie is httpOnly, JS can't read it anyway, and the only
// way to know if a session is actually still valid is to ask the server.
export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  // Starts true and MUST get cleared by the check below, unconditionally —
  // this is exactly the bug class documented in learning.md §17
  // (SolMonitoringTab's loading state): a useState(true) that isn't
  // guaranteed to flip back is a real, previously-shipped bug in this same
  // codebase. The .finally() here is what makes true safe to use as the
  // initial value this time.
  const [checking, setChecking] = useState(true);

  function checkSession() {
    setChecking(true);
    return api
      .getCurrentAdmin()
      .then((data) => setAdmin(data.admin))
      .catch(() => setAdmin(null))
      .finally(() => setChecking(false));
  }

  useEffect(() => {
    checkSession();
  }, []);

  async function login(email, password) {
    const { admin } = await api.adminLogin(email, password);
    setAdmin(admin);
  }

  async function logout() {
    await api.adminLogout().catch(() => {}); // clear local state either way
    setAdmin(null);
  }

  return (
    <AdminAuthContext.Provider value={{ admin, checking, login, logout }}>{children}</AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within an AdminAuthProvider");
  return ctx;
}
