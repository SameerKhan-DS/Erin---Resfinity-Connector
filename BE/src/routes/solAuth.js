import { Router } from "express";
import bcrypt from "bcrypt";
import { prisma } from "../sol/db.js";
import { createSession, setSessionCookie, clearSessionCookie, requireAdminAuth, getSessionIdFromRequest } from "../sol/adminAuth.js";

const router = Router();

// Deliberately NOT behind requireAdminAuth — logging in is how you get a
// session in the first place.
router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password) {
    return res.status(400).json({ message: "email and password are required" });
  }

  const admin = await prisma.admin.findUnique({ where: { email: String(email).trim().toLowerCase() } });
  // Same message whether the email doesn't exist or the password is wrong —
  // a different message for "no such account" would let a caller enumerate
  // which emails have admin accounts.
  if (!admin || !admin.enabled) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const valid = await bcrypt.compare(password, admin.passwordHash);
  if (!valid) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const session = await createSession(admin.id);
  setSessionCookie(res, session.id);

  // Display-only, not awaited before responding — same reasoning as
  // Consumer.lastUsedAt in consumerAuth.js (a long-lived process, no
  // durability risk in letting it finish in the background).
  prisma.admin
    .update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } })
    .catch((err) => console.error("[solAuth] lastLoginAt update failed:", err));

  res.json({ admin: { id: admin.id, email: admin.email, name: admin.name } });
});

router.post("/logout", async (req, res) => {
  const sessionId = getSessionIdFromRequest(req);
  if (sessionId) {
    // Deleting a session that doesn't exist is a no-op, not an error —
    // logging out twice (e.g. a double-click) should never surface a failure.
    await prisma.session.deleteMany({ where: { id: sessionId } });
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get("/me", requireAdminAuth, (req, res) => {
  res.json({ admin: req.admin });
});

export default router;
