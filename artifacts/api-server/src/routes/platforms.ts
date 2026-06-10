import { Router } from "express";
import { db, platformsTable } from "@workspace/db";

const router = Router();

router.get("/", async (_req, res) => {
  const platforms = await db.select().from(platformsTable);
  res.json(platforms);
});

export default router;
