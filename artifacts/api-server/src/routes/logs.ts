import { Router } from "express";
import { db, logsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { ListLogsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const parsed = ListLogsQueryParams.safeParse({
    taskId: req.query["taskId"] !== undefined ? Number(req.query["taskId"]) : undefined,
    limit: req.query["limit"] !== undefined ? Number(req.query["limit"]) : undefined,
  });

  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }

  const { taskId, limit } = parsed.data;

  let query = db.select().from(logsTable).orderBy(desc(logsTable.createdAt)).$dynamic();

  if (taskId !== null && taskId !== undefined) {
    query = query.where(eq(logsTable.taskId, taskId));
  }

  if (limit !== null && limit !== undefined) {
    query = query.limit(limit);
  } else {
    query = query.limit(200);
  }

  const logs = await query;

  res.json(logs.map((l) => ({
    id: l.id,
    taskId: l.taskId,
    platform: l.platform,
    action: l.action,
    level: l.level,
    message: l.message,
    createdAt: l.createdAt.toISOString(),
  })).reverse());
});

export default router;
