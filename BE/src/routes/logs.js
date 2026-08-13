import { Router } from "express";
import { listLogs } from "../logs/logger.js";

const router = Router();

router.get("/", async (req, res) => {
  res.json(await listLogs());
});

export default router;
