import "dotenv/config";
import express from "express";
import cors from "cors";
import searchRouter from "./routes/search.js";
import bookingRouter from "./routes/booking.js";
import adminRouter from "./routes/admin.js";
import archiveRouter from "./routes/archive.js";
import logsRouter from "./routes/logs.js";
import locationsRouter from "./routes/locations.js";
import solAdminRouter from "./routes/solAdmin.js";
import solMonitoringRouter from "./routes/solMonitoring.js";
import solConnectorsRouter from "./routes/solConnectors.js";
import solConsumersRouter from "./routes/solConsumers.js";
import solAuthRouter from "./routes/solAuth.js";
import consumersRouter from "./routes/consumers.js";
import "./sol/subscribers/auditSubscriber.js"; // side effect: registers SOL Core's audit listeners
import { seedKnownConnectors } from "./sol/seedConnectors.js";
import { seedKnownConsumers } from "./sol/seedConsumers.js";

await seedKnownConnectors();
await seedKnownConsumers();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// Legacy-only surface — each of these 5 routers gates itself internally
// (router.use(requireLegacyEnabled), not applied here at the mount level).
// A mount-level gate was tried first and was a real bug: "/api/admin" is a
// PREFIX match in Express, and also matches "/api/admin/sol/*" — gating it
// here would have 404'd SOL's own admin/auth routes too. locationsRouter is
// not gated at all — it's shared with SOL's own Projection tab (its
// location dropdown) and must stay reachable regardless of this flag.
app.use("/api/search", searchRouter);
app.use("/api", bookingRouter);
app.use("/api/admin", adminRouter);
app.use("/api/admin", archiveRouter);
app.use("/api/logs", logsRouter);
app.use("/api/locations", locationsRouter);
// Deliberately mounted BEFORE requireAdminAuth applies to the other
// /api/admin/sol/* routers below — logging in is how you get a session.
app.use("/api/admin/sol/auth", solAuthRouter);
app.use("/api/admin/sol", solAdminRouter);
app.use("/api/admin/sol", solMonitoringRouter);
app.use("/api/admin/sol", solConnectorsRouter);
app.use("/api/admin/sol", solConsumersRouter);
app.use("/api/consumers", consumersRouter);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: err.message ?? "Internal server error" });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Resfinity POC backend listening on http://localhost:${PORT}`);
});
