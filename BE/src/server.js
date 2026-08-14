import "dotenv/config";
import express from "express";
import cors from "cors";
import searchRouter from "./routes/search.js";
import bookingRouter from "./routes/booking.js";
import adminRouter from "./routes/admin.js";
import archiveRouter from "./routes/archive.js";
import logsRouter from "./routes/logs.js";
import locationsRouter from "./routes/locations.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/search", searchRouter);
app.use("/api", bookingRouter);
app.use("/api/admin", adminRouter);
app.use("/api/admin", archiveRouter);
app.use("/api/logs", logsRouter);
app.use("/api/locations", locationsRouter);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: err.message ?? "Internal server error" });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Resfinity POC backend listening on http://localhost:${PORT}`);
});
