import { randomBytes } from "node:crypto";
// Native bindings (libuv threadpool), not the pure-JS bcryptjs — measured
// under the read-load test (plan.md): bcryptjs's hashing runs on the main JS
// thread, so concurrent requests' bcrypt.compare() calls competed with each
// other and with the rest of the event loop; the native package offloads
// the actual hashing work off-thread instead. Same standard bcrypt hash
// format ($2a$/$2b$) either way, so existing Consumer.clientSecretHash rows
// in the DB remain valid — no rehashing/migration needed.
import bcrypt from "bcrypt";
import { prisma } from "./db.js";
import { getAdminFromSession } from "./adminAuth.js";

const BCRYPT_ROUNDS = 10;

export function generateClientId() {
  return `sol_${randomBytes(12).toString("hex")}`;
}

export function generateClientSecret() {
  return randomBytes(32).toString("hex");
}

export function hashSecret(secret) {
  return bcrypt.hash(secret, BCRYPT_ROUNDS);
}

function unauthorized(res, message) {
  // Real WWW-Authenticate header — this is genuine HTTP Basic Auth, not a
  // custom scheme, so the correct challenge header is part of doing it right.
  res.set("WWW-Authenticate", 'Basic realm="SOL Consumers"');
  return res.status(401).json({ message });
}

/**
 * Guards /api/consumers/* — accepts EITHER a real Consumer's HTTP Basic Auth
 * credentials OR the static internal admin token (only ever sent by the SOL
 * Platform FE's own Projection tester, which has no real consumer identity
 * to authenticate as — there's no admin login/session system anywhere in
 * this app to check instead). Two distinct trust levels, kept separate
 * rather than blurred into one "it's authenticated somehow" check.
 *
 * Sets `req.consumer` (the row, minus the secret hash) when a real consumer
 * authenticated; leaves it `null` for the internal-token path, since that
 * path has no consumer identity — callers must handle both.
 *
 * Also sets `req.admin` — best-effort, independent of which branch below
 * authenticates the request. A browser hitting this route through the SOL
 * Platform's own Projection tab (Sandbox mode) is a logged-in admin's
 * session either way, whether that request used the internal-token bypass
 * or real Consumer Basic Auth — this is what lets the resulting
 * IngestionRun record WHO ran it, on top of WHAT consumer identity (or lack
 * of one) it used. Null for a real external consumer's own HTTP client,
 * which never carries our session cookie — harmless, not an error.
 */
export async function requireConsumerAuth(req, res, next) {
  try {
    req.admin = await getAdminFromSession(req);

    const internalToken = req.headers["x-internal-admin-token"];
    if (process.env.SOL_INTERNAL_ADMIN_TOKEN && internalToken === process.env.SOL_INTERNAL_ADMIN_TOKEN) {
      req.consumer = null;
      req.isInternalAdmin = true;
      return next();
    }

    const [scheme, encoded] = (req.headers.authorization ?? "").split(" ");
    if (scheme !== "Basic" || !encoded) {
      return unauthorized(res, "Missing credentials — expected Authorization: Basic <base64 clientId:clientSecret>");
    }

    let clientId, clientSecret;
    try {
      [clientId, clientSecret] = Buffer.from(encoded, "base64").toString("utf-8").split(":");
    } catch {
      return unauthorized(res, "Malformed credentials");
    }
    if (!clientId || !clientSecret) {
      return unauthorized(res, "Malformed credentials");
    }

    const consumer = await prisma.consumer.findUnique({ where: { clientId } });
    if (!consumer || !consumer.enabled) {
      return unauthorized(res, "Invalid client ID, or this consumer is disabled");
    }

    const valid = await bcrypt.compare(clientSecret, consumer.clientSecretHash);
    if (!valid) {
      return unauthorized(res, "Invalid client secret");
    }

    // Display-only field (shown in the Consumers tab) — not awaited before
    // continuing. The request doesn't need this write to finish, and this
    // path is a long-lived Express process (not a short CLI script that
    // might exit before the write lands — see eventBus.js's own comment on
    // why THAT context does need to await), so there's no real durability
    // risk in letting it finish in the background.
    prisma.consumer
      .update({ where: { id: consumer.id }, data: { lastUsedAt: new Date() } })
      .catch((err) => console.error("[consumerAuth] lastUsedAt update failed:", err));

    const { clientSecretHash, ...safeConsumer } = consumer;
    req.consumer = safeConsumer;
    req.isInternalAdmin = false;
    next();
  } catch (err) {
    next(err);
  }
}
