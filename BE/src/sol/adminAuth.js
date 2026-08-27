import bcrypt from "bcrypt";
import { prisma } from "./db.js";

const BCRYPT_ROUNDS = 10;
const SESSION_COOKIE = "sol_session";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24h fixed expiry — no sliding window, kept simple on purpose

export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

// No cookie-parsing dependency — only one cookie is ever read here, and the
// project's own convention (postToErin, CodeBlock's virtualization) already
// prefers a small hand-rolled helper over a dependency for a narrow need.
function getCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  const match = header.split(";").map((c) => c.trim()).find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

export async function createSession(adminId) {
  return prisma.session.create({
    data: { adminId, expiresAt: new Date(Date.now() + SESSION_TTL_MS) },
  });
}

export function setSessionCookie(res, sessionId) {
  res.cookie(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_MS,
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE);
}

export function getSessionIdFromRequest(req) {
  return getCookie(req, SESSION_COOKIE);
}

/**
 * Best-effort, side-effect-free session lookup — returns the admin
 * ({id, email, name}) or null, never throws, never responds. Used by
 * requireAdminAuth below (where a missing/invalid session IS an error) and
 * by requireConsumerAuth (sol/consumerAuth.js), where it's an OPTIONAL
 * enrichment: a browser calling /api/consumers/properties via the Projection
 * tab's Sandbox mode is still the same logged-in admin's session, whether
 * they're using the internal-token bypass or testing real Consumer
 * credentials — this is what lets that request's IngestionRun record WHO,
 * on top of whatever consumer identity (or lack of one) the request used.
 */
export async function getAdminFromSession(req) {
  const sessionId = getSessionIdFromRequest(req);
  if (!sessionId) return null;

  const session = await prisma.session.findUnique({ where: { id: sessionId }, include: { admin: true } });
  if (!session || session.expiresAt < new Date() || !session.admin.enabled) return null;

  const { passwordHash, ...safeAdmin } = session.admin;
  return safeAdmin;
}

/**
 * Guards /api/admin/sol/* — closes the real, previously-open gap (Risk #11,
 * plan.md): these routes had zero authentication until this phase. Sets
 * `req.admin` ({id, email, name}) on success; every route can now thread
 * `req.admin.id` into IngestionRun.adminId the same way requireConsumerAuth
 * already threads req.consumer.id into IngestionRun.consumerId.
 */
export async function requireAdminAuth(req, res, next) {
  try {
    if (!getSessionIdFromRequest(req)) {
      return res.status(401).json({ message: "Not logged in" });
    }

    const admin = await getAdminFromSession(req);
    if (!admin) {
      return res.status(401).json({ message: "Session expired or invalid — please log in again" });
    }

    req.admin = admin;
    next();
  } catch (err) {
    next(err);
  }
}
