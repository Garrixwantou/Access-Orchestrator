import { Router } from "express";
import { db, tasksTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { GetTaskParams } from "@workspace/api-zod";

const router = Router();

router.get("/", async (_req, res) => {
  const tasks = await db.select().from(tasksTable).orderBy(desc(tasksTable.createdAt));
  res.json(tasks.map((t) => ({
    id: t.id,
    type: t.type,
    userId: t.userId,
    userName: t.userName,
    status: t.status,
    platformsTotal: t.platformsTotal,
    platformsDone: t.platformsDone,
    startedAt: t.startedAt ? t.startedAt.toISOString() : null,
    completedAt: t.completedAt ? t.completedAt.toISOString() : null,
    createdAt: t.createdAt.toISOString(),
  })));
});

router.get("/:id", async (req, res) => {
  const parsed = GetTaskParams.safeParse({ id: Number(req.params["id"]) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [task] = await db.select().from(tasksTable).where(eq(tasksTable.id, parsed.data.id));
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.json({
    id: task.id,
    type: task.type,
    userId: task.userId,
    userName: task.userName,
    status: task.status,
    platformsTotal: task.platformsTotal,
    platformsDone: task.platformsDone,
    startedAt: task.startedAt ? task.startedAt.toISOString() : null,
    completedAt: task.completedAt ? task.completedAt.toISOString() : null,
    createdAt: task.createdAt.toISOString(),
  });
});

export default router;
