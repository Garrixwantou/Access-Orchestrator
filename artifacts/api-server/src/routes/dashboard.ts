import { Router } from "express";
import { db, usersTable, tasksTable, logsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { sql } from "drizzle-orm";

const router = Router();

router.get("/stats", async (_req, res) => {
  const [userStats] = await db.select({
    total: sql<number>`count(*)::int`,
    active: sql<number>`count(*) filter (where status = 'active')::int`,
    offboarded: sql<number>`count(*) filter (where status = 'offboarded')::int`,
  }).from(usersTable);

  const [taskStats] = await db.select({
    total: sql<number>`count(*)::int`,
    running: sql<number>`count(*) filter (where status = 'running')::int`,
    completed: sql<number>`count(*) filter (where status = 'completed')::int`,
    failed: sql<number>`count(*) filter (where status = 'failed')::int`,
  }).from(tasksTable);

  const recentLogs = await db.select().from(logsTable).orderBy(desc(logsTable.createdAt)).limit(20);

  res.json({
    totalUsers: userStats?.total ?? 0,
    activeUsers: userStats?.active ?? 0,
    offboardedUsers: userStats?.offboarded ?? 0,
    totalTasks: taskStats?.total ?? 0,
    runningTasks: taskStats?.running ?? 0,
    completedTasks: taskStats?.completed ?? 0,
    failedTasks: taskStats?.failed ?? 0,
    recentActivity: recentLogs.map((l) => ({
      id: l.id,
      taskId: l.taskId,
      platform: l.platform,
      action: l.action,
      level: l.level,
      message: l.message,
      createdAt: l.createdAt.toISOString(),
    })).reverse(),
  });
});

export default router;
